"""
notificaciones.py — Avisos por correo desde el servidor (Resend).
Solo administradores y auditores; límite por usuario para que nadie dispare costos ni spam.
"""
import json
import os
import time
from collections import defaultdict, deque

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlmodel import Session, select
from backend.database import get_session
from pydantic import BaseModel, Field

from backend import auth
from backend.models import AvisoAutomatico, Usuario
from backend.services import correo_service as correo

router = APIRouter(prefix="/api/v1/notificaciones", tags=["Notificaciones"])

ROLES_AVISAN = ("Super Admin", "Admin", "Auditor")
ROLES_CORREO_LIBRE = ("Super Admin", "Admin")
PAUSA_ENVIO = 0.6  # Resend admite ~2 correos por segundo
LIMITE_POR_HORA = 30  # ponytail: en memoria por proceso; con varios workers mover a Redis/Postgres
_envios: dict[int, deque] = defaultdict(deque)


class AvisoApertura(BaseModel):
    tipo: str = Field(pattern="^(AC|PM)$")
    area: str = Field(default="", max_length=150)
    origen: str = Field(default="SGC", max_length=120)
    referencia: str = Field(default="", max_length=80)
    descripcion: str = Field(default="", max_length=4000)
    destinatarios: list[str] = Field(min_length=1, max_length=correo.MAX_DESTINATARIOS)


class EnvioUnidad(BaseModel):
    unidad: str = Field(min_length=2, max_length=150)
    destinatarios: list[str] = Field(min_length=1, max_length=correo.MAX_DESTINATARIOS)


class Recordatorios(BaseModel):
    titulo: str = Field(min_length=3, max_length=150)
    mensaje: str = Field(min_length=10, max_length=4000)
    envios: list[EnvioUnidad] = Field(min_length=1, max_length=80)


class AvisoLibre(BaseModel):
    asunto: str = Field(min_length=3, max_length=200)
    mensaje: str = Field(min_length=3, max_length=4000)
    destinatarios: list[str] = Field(min_length=1, max_length=correo.MAX_DESTINATARIOS)


def _controlar_ritmo(usuario_id: int) -> None:
    ahora, cola = time.time(), _envios[usuario_id]
    while cola and ahora - cola[0] > 3600:
        cola.popleft()
    if len(cola) >= LIMITE_POR_HORA:
        raise HTTPException(status_code=429, detail="Demasiados avisos en la última hora. Intenta más tarde.")
    cola.append(ahora)


@router.get("/estado")
def estado(_: Usuario = Depends(auth.usuario_actual)):
    return {"activo": correo.configurado(), "remitente": correo.remitente()}


@router.post("/apertura")
def aviso_apertura(datos: AvisoApertura, request: Request, usuario: Usuario = Depends(auth.requiere_rol(*ROLES_AVISAN))):
    para = correo.limpiar_destinatarios(datos.destinatarios)
    _controlar_ritmo(usuario.id)
    url = str(request.base_url).rstrip("/")
    asunto, cuerpo, texto = correo.plantilla_apertura(datos.tipo, datos.area, datos.origen, datos.referencia,
                                                      datos.descripcion, usuario.nombre, url)
    id_correo = correo.enviar(para, asunto, cuerpo, texto, responder_a=usuario.email)
    return {"enviado": True, "id": id_correo, "destinatarios": para}


@router.post("/libre")
def aviso_libre(datos: AvisoLibre, request: Request, usuario: Usuario = Depends(auth.requiere_rol(*ROLES_CORREO_LIBRE))):
    """Correo redactado por un administrador (cualquier aviso que no tenga plantilla)."""
    para = correo.limpiar_destinatarios(datos.destinatarios)
    _controlar_ritmo(usuario.id)
    asunto, cuerpo, texto = correo.plantilla_libre(datos.asunto.strip(), datos.mensaje.strip(), usuario.nombre,
                                                   str(request.base_url).rstrip("/"))
    id_correo = correo.enviar(para, asunto, cuerpo, texto, responder_a=usuario.email)
    return {"enviado": True, "id": id_correo, "destinatarios": para}


@router.post("/recordatorios")
def recordatorios(datos: Recordatorios, request: Request, usuario: Usuario = Depends(auth.requiere_rol(*ROLES_CORREO_LIBRE))):
    """Recordatorio manual a varias unidades (p. ej. matrices sin entregar). Cuenta como una sola acción en el límite."""
    _controlar_ritmo(usuario.id)
    url = correo.url_portal(request)
    resultados = []
    for envio in datos.envios:
        try:
            para = correo.limpiar_destinatarios(envio.destinatarios)
            asunto, cuerpo, texto = correo.plantilla_recordatorio(envio.unidad, datos.titulo.strip(), datos.mensaje.strip(), usuario.nombre, url)
            correo.enviar(para, asunto, cuerpo, texto, responder_a=os.getenv("BUZON_CORREO") or usuario.email)
            resultados.append({"unidad": envio.unidad, "enviado": True, "destinatarios": para})
        except HTTPException as ex:
            resultados.append({"unidad": envio.unidad, "enviado": False, "error": str(ex.detail)})
        time.sleep(PAUSA_ENVIO)
    return {"enviados": sum(r["enviado"] for r in resultados), "resultados": resultados}


@router.get("/avisos-automaticos")
def avisos_automaticos(limite: int = 300, usuario: Usuario = Depends(auth.requiere_rol(*ROLES_CORREO_LIBRE)),
                       session: Session = Depends(get_session)):
    """Lo que generó la tarea diaria (recordatorios, avisos de incumplimiento, oficios por emitir)."""
    filas = session.exec(select(AvisoAutomatico).order_by(AvisoAutomatico.fecha.desc()).limit(max(1, min(limite, 1000)))).all()
    return {"modo": os.getenv("AVISOS_MODO", "simulacion"), "arranque": os.getenv("AVISOS_ARRANQUE", ""), "avisos": [f.model_dump() for f in filas]}


class AvisoEvidencia(BaseModel):
    tipo: str = Field(pattern="^(AC|PM)$")
    id: str = Field(min_length=1, max_length=40)
    accion: str = Field(pattern="^(solicitar|atender)$")
    nota: str = Field(default="", max_length=2000)


@router.post("/evidencia")
def aviso_evidencia(datos: AvisoEvidencia, request: Request, session: Session = Depends(get_session),
                    usuario: Usuario = Depends(auth.usuario_actual)):
    """Auditor → área ('solicitar' evidencia adicional, con nota) o área → auditor ('atender'). El servidor registra la
    solicitud en la AC/PM y avisa por correo; los destinatarios salen del catálogo y del directorio, nunca de la petición."""
    from datetime import datetime as _dt
    from backend.models import BitacoraServidor, EstadoPortal
    from backend.services import avisos_motor as motor
    from backend.services.flujo_reglas import _sin_acceso
    from backend.tareas.avisos_diarios import _contactos

    def fila(clave):
        return session.exec(select(EstadoPortal).where(EstadoPortal.organismo_id == usuario.organismo_id, EstadoPortal.clave == clave)).first()

    def leer(clave, defecto):
        f = fila(clave)
        try:
            return json.loads(f.valor) if f else defecto
        except ValueError:
            return defecto

    clave = "sgc-acciones-correctivas" if datos.tipo == "AC" else "sgc-planes-mejora"
    f = session.exec(select(EstadoPortal).where(EstadoPortal.organismo_id == usuario.organismo_id, EstadoPortal.clave == clave).with_for_update()).first()
    lista = json.loads(f.valor) if f else []
    reg = next((r for r in lista if str(r.get("id")) == datos.id), None)
    if not reg:
        raise HTTPException(status_code=404, detail="Registro no encontrado.")
    areas = leer("sgc-config-areas-detalle", [])
    sols = [x for x in (reg.get("solicitudes_evidencia") or []) if isinstance(x, dict)]
    abierta = bool(sols) and not sols[-1].get("atendida_fecha")
    ahora = _dt.utcnow().strftime("%Y-%m-%dT%H:%M:%S.000Z")
    if datos.accion == "solicitar":
        if abierta:
            raise HTTPException(status_code=409, detail="Ya hay una solicitud de evidencia pendiente de atender.")
        if len(datos.nota.strip()) < 10:
            raise HTTPException(status_code=422, detail="Escribe qué evidencia falta (mínimo 10 caracteres).")
        nuevo = {**reg, "evidencia_solicitada": True,
                 "solicitudes_evidencia": [*sols, {"fecha": ahora, "por": usuario.nombre, "nota": datos.nota.strip()}]}
    else:
        if _sin_acceso(usuario, reg, areas):
            raise HTTPException(status_code=403, detail="Este registro pertenece a otra área.")
        if not abierta:
            raise HTTPException(status_code=409, detail="No hay solicitud de evidencia pendiente.")
        nuevo = {**reg, "evidencia_solicitada": False,
                 "solicitudes_evidencia": [*sols[:-1], {**sols[-1], "atendida_fecha": ahora, "atendida_por": usuario.nombre}]}
    try:
        titulo, mensaje = motor.aviso_evidencia(nuevo, datos.accion, usuario)
    except ValueError as e:
        raise HTTPException(status_code=409, detail=str(e)) from e
    _controlar_ritmo(usuario.id)
    f.valor = json.dumps([nuevo if r is reg else r for r in lista], ensure_ascii=False)
    f.actualizado, f.actualizado_por = _dt.utcnow(), usuario.nombre
    session.add(f)
    session.add(BitacoraServidor(organismo_id=usuario.organismo_id, usuario_id=usuario.id, usuario=usuario.nombre, rol=usuario.rol, clave=clave,
                                 modificados=1, detalle=json.dumps([{"accion": "modificado", "registro": reg.get("folio_codigo") or reg.get("folio"),
                                                                     "campos": ["solicitudes_evidencia", "evidencia_solicitada"]}], ensure_ascii=False)))
    session.commit()
    # Aviso por correo (si falla, la solicitud ya quedó registrada en el portal).
    activos = [u for u in session.exec(select(Usuario).where(Usuario.organismo_id == usuario.organismo_id)).all() if u.activo and u.email]
    directorio = [{"email": u.email, "nombre": u.nombre} for u in activos]
    area = reg.get("area") or reg.get("gerencia_coordinacion") or ""
    if datos.accion == "solicitar":
        para = motor.destinatarios_registro(nuevo, _contactos(area, areas, leer("sgc-config-direcciones-detalle", [])), directorio)
    else:
        auditor = str(reg.get("auditor_email") or "").lower()
        para = [auditor] if auditor in {d["email"].lower() for d in directorio} else []
    enviado, error = False, None
    if para:
        try:
            asunto, cuerpo, texto = correo.plantilla_recordatorio(area or "SGC", titulo, mensaje, usuario.nombre, correo.url_portal(request))
            correo.enviar(correo.limpiar_destinatarios(para), asunto, cuerpo, texto, responder_a=usuario.email)
            enviado = True
        except HTTPException as e:
            error = str(e.detail)
    else:
        error = "No hay correo a quién avisar (revisa el catálogo de áreas o el correo del auditor en Usuarios)."
    return {"registro": nuevo, "enviado": enviado, "destinatarios": para, "error": error}
