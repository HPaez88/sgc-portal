"""
recuperar_asignacion_auditor.py — Recupera del registro del servidor quién asignó el auditor de cada AC/PM (pedido de
@human 2026-12-11: la AC#20/2026 estaba en revisión del auditor y nadie sabía quién la había asignado; el portal no lo
anotaba en la bitácora). Por cada AC/PM con auditor y sin "auditor_asignado_por":
  - guarda quién lo asignó (el último usuario que cambió auditor_cierre en el registro del servidor), y
  - agrega a la bitácora el movimiento con su fecha real, para que se encuentre con el buscador.

Uso: docker exec sgc-app python -m backend.scripts.recuperar_asignacion_auditor [--aplicar]
"""
import json
import sys
from datetime import UTC, datetime

from sqlmodel import Session, select

CLAVES = {"sgc-acciones-correctivas": "ACCIONES_CORRECTIVAS", "sgc-planes-mejora": "PLANES_MEJORA"}
BITACORA = "sgc-bitacora-movimientos"


def asignaciones(filas) -> dict:
    """{folio: (usuario, rol, fecha)} del último cambio de auditor_cierre hecho por una persona (no por scripts)."""
    out = {}
    for f in filas:
        if (f.usuario or "").startswith("script ") or f.rol == "Sistema":
            continue
        for d in json.loads(f.detalle or "[]"):
            if d.get("registro") and "auditor_cierre" in (d.get("campos") or []):
                out[d["registro"]] = (f.usuario, f.rol, f.fecha)
    return out


def movimiento(reg: dict, modulo: str, usuario: str, rol: str, fecha: datetime) -> dict:
    folio = reg.get("folio_codigo") or reg.get("folio") or f"#{reg.get('id')}"
    return {
        "id": f"MOV-REC-{folio}-{int(fecha.timestamp())}", "timestamp": fecha.strftime("%Y-%m-%dT%H:%M:%S.000Z"),
        "usuario_id": None, "usuario_nombre": usuario, "usuario_email": "", "usuario_rol": rol, "usuario_area": "",
        "modulo": modulo, "accion": "CAMBIO_ESTADO", "folio": folio,
        "descripcion": f"{folio}: Solicitud de cierre → Revisión del auditor · auditor: {reg.get('auditor_cierre')}",
        "detalles": f"Área: {reg.get('area') or '-'} · recuperado del registro del servidor",
    }


def _prueba():
    class F:  # fila mínima del registro del servidor
        def __init__(self, usuario, rol, detalle):
            self.usuario, self.rol, self.detalle, self.fecha = usuario, rol, json.dumps(detalle), datetime(2026, 11, 26, 19, 14)
    filas = [F("script x", "Sistema", [{"registro": "AC#1", "campos": ["auditor_cierre"]}]),
             F("Gladys", "Admin", [{"registro": "AC#20/2026", "campos": ["auditor_cierre", "estado"]}])]
    a = asignaciones(filas)
    assert list(a) == ["AC#20/2026"] and a["AC#20/2026"][0] == "Gladys"
    m = movimiento({"folio_codigo": "AC#20/2026", "auditor_cierre": "Irasema"}, "ACCIONES_CORRECTIVAS", *a["AC#20/2026"])
    assert m["folio"] == "AC#20/2026" and "Irasema" in m["descripcion"] and m["timestamp"] == "2026-11-26T19:14:00.000Z"


if __name__ == "__main__":
    _prueba()
    from backend.database import engine
    from backend.models import BitacoraServidor, EstadoPortal

    aplicar = "--aplicar" in sys.argv
    with Session(engine) as s:
        fb = s.exec(select(EstadoPortal).where(EstadoPortal.clave == BITACORA, EstadoPortal.organismo_id == 1)).first()
        bitacora = json.loads(fb.valor)
        nuevos_mov, cambios_srv = [], []
        for clave, modulo in CLAVES.items():
            fila = s.exec(select(EstadoPortal).where(EstadoPortal.clave == clave, EstadoPortal.organismo_id == 1)).first()
            filas = s.exec(select(BitacoraServidor).where(BitacoraServidor.clave == clave).order_by(BitacoraServidor.id)).all()
            quien = asignaciones(filas)
            lista = json.loads(fila.valor)
            nueva_lista = []
            for r in lista:
                folio = r.get("folio_codigo") or r.get("folio")
                if r.get("auditor_cierre") and not r.get("auditor_asignado_por") and folio in quien:
                    usuario, rol, fecha = quien[folio]
                    print(f"{folio}: auditor {r['auditor_cierre']} · asignó {usuario} ({rol}) el {fecha:%Y-%m-%d %H:%M} UTC")
                    nuevos_mov.append(movimiento(r, modulo, usuario, rol, fecha))
                    cambios_srv.append({"accion": "modificado", "registro": folio, "campos": ["auditor_asignado_por"], "antes": r})
                    r = {**r, "auditor_asignado_por": usuario}
                nueva_lista.append(r)
            fila.valor = json.dumps(nueva_lista, ensure_ascii=False)
            fila.actualizado, fila.actualizado_por = datetime.now(UTC).replace(tzinfo=None), "script recuperar_asignacion_auditor"
            s.add(fila)
        if not aplicar:
            print(f"{len(nuevos_mov)} por recuperar. Solo muestra; agrega --aplicar para hacerlo.")
            sys.exit(0)
        ya = {m.get("id") for m in bitacora}
        bitacora = sorted(bitacora + [m for m in nuevos_mov if m["id"] not in ya], key=lambda m: m.get("timestamp") or "", reverse=True)
        fb.valor = json.dumps(bitacora, ensure_ascii=False)
        s.add(fb)
        s.add(BitacoraServidor(organismo_id=1, usuario="script recuperar_asignacion_auditor", rol="Sistema", clave="sgc-acciones-correctivas",
                               modificados=len(cambios_srv), detalle=json.dumps(cambios_srv, ensure_ascii=False)))
        s.commit()
        print(f"Hecho: {len(nuevos_mov)} asignaciones recuperadas y agregadas a la bitácora.")
