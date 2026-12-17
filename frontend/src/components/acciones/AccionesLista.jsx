import { areaFiltroInicial } from '../../constants/areas';
import React, { useEffect, useState } from 'react';
import { Search, SlidersHorizontal, RotateCcw, ChevronRight, Eye, Mail, CalendarClock } from 'lucide-react';
import { ORIGENES_AC, FILTROS_ESTADO, cumpleFiltroEstado, getVencimiento, can } from '../../constants';
import { getFechaCompromiso, formatearFecha, esPorAbrir, etiquetaOrigen, correosDe, puedeMoverFechas, ajustarFechaSeguimiento, fechaISO, parseFecha, esCerrado, normalizarEstado } from '../../constants/workflow';
import { useSGC } from '../../SGCContext';
import { useToast } from '../common/Toast';
import PorAbrirPanel from '../common/PorAbrirPanel';
import ModalCorreo, { puedeMandarCorreo } from '../common/ModalCorreo';
import ReportesCorreccionPanel from './ReportesCorreccionPanel';
import { useLocalStorage } from '../../hooks';
import { CLAVE_RC } from '../../constants/reportesCorreccion';
import CampoFecha from '../common/CampoFecha';
import { EtiquetaCambio } from '../common/SolicitudCambio';
import ModalBase from '../common/ModalBase';
import Paginacion, { usePaginado } from '../common/Paginacion';

const noConformidadDe = (ac) => ac.descripcion_no_conformidad_final || ac.descripcion_no_conformidad_original || ac.descripcion_problema || '';

const correoInicial = (ac) => ({
  para: correosDe(ac).join(', '),
  asunto: `${ac.folio_codigo || 'Acción correctiva'} — ${ac.area || ''}`,
  mensaje: `Buen día,

Respecto a la acción correctiva ${ac.folio_codigo || ''} (${ac.area || ''}):
${noConformidadDe(ac).slice(0, 500)}

`,
});

export default function AccionesLista({ 
  accionesCorrectivas, 
  setAccionesCorrectivas,
  setForm, 
  setEquipo, 
  setCausas, 
  setActividades, 
  setVista, 
  setStep, 
  resetForm, 
  eliminarAC, 
  usuarioLogueado,
  getEstadoColor,
  getEstadoLabel
}) {
  const [filtroAnio, setFiltroAnio] = useState('');
  // Por defecto solo abiertas; las cerradas se consultan con el filtro de estado.
  const [filtroEstado, setFiltroEstado] = useState('GRUPO_ABIERTOS');
  const [filtroOrigen, setFiltroOrigen] = useState('');
  // Cada quien entra viendo su área (auditores incluidos); el SGC entra con todas.
  const [filtroArea, setFiltroArea] = useState(() => areaFiltroInicial(usuarioLogueado));
  const [filtroTexto, setFiltroTexto] = useState('');
  const [filtroVencimiento, setFiltroVencimiento] = useState('');
  const [mostrarFiltrosMobile, setMostrarFiltrosMobile] = useState(false);
  const [correoPara, setCorreoPara] = useState(null);
  // Cambio rápido de la fecha de seguimiento (Super Admin y gescobar@); no cuenta como replanteo.
  const { registrarMovimiento } = useSGC();
  const toast = useToast();
  const [fechaEdit, setFechaEdit] = useState(null); // { ac, fecha }
  const moverFechas = puedeMoverFechas(usuarioLogueado);
  const guardarFecha = (ac) => {
    const f = parseFecha(fechaEdit?.fecha);
    if (!f) return;
    if (f.getDay() === 0 || f.getDay() === 6) { toast.warning('La fecha debe caer en día hábil (lunes a viernes).'); return; }
    const anterior = formatearFecha(getFechaCompromiso(ac));
    setAccionesCorrectivas((prev) => prev.map((r) => (r.id === ac.id
      ? ajustarFechaSeguimiento(r, { nuevaFecha: fechaEdit.fecha, nota: 'Cambio rápido desde la lista', por: usuarioLogueado?.nombre || 'SGC' })
      : r)));
    registrarMovimiento?.({
      modulo: 'ACCIONES_CORRECTIVAS', accion: 'AJUSTE_FECHA_SEGUIMIENTO',
      descripcion: `Ajuste de fecha de ${ac.folio_codigo}: ${anterior} → ${formatearFecha(fechaEdit.fecha)} (cambio rápido, no cuenta como replanteo)`,
      folio: ac.folio_codigo || '',
    });
    setFechaEdit(null);
  };
  const esAdmin = puedeMandarCorreo(usuarioLogueado);

  const areasFiltro = [...new Set([...accionesCorrectivas.map((ac) => ac.area), filtroArea].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));

  // Obtener años únicos de las acciones
  const aniosRaw = accionesCorrectivas.map(ac => ac.fecha_creacion_borrador ? new Date(ac.fecha_creacion_borrador).getFullYear() : null).filter(Boolean);
  const años = [...new Set(aniosRaw)].sort((a,b) => b - a);
  
  // Filtrar acciones (estado canónico + búsqueda + vencimiento)
  const [pestana, setPestana] = useState('control');
  const [reportesRC] = useLocalStorage(CLAVE_RC, []);
  const totalRC = (reportesRC || []).length;
  const porAbrir = accionesCorrectivas.filter(esPorAbrir);
  const enControl = accionesCorrectivas.filter((r) => !esPorAbrir(r));
  const accionesFiltradas = enControl.filter(ac => {
    const anioAC = ac.fecha_creacion_borrador ? new Date(ac.fecha_creacion_borrador).getFullYear() : null;
    if (filtroAnio && anioAC !== parseInt(filtroAnio)) return false;
    if (!cumpleFiltroEstado(ac.estado, filtroEstado)) return false;
    if (filtroOrigen && ac.origen !== filtroOrigen) return false;
    if (filtroArea && ac.area !== filtroArea) return false;

    if (filtroVencimiento) {
      const nivel = getVencimiento(ac).nivel;
      if (nivel !== filtroVencimiento) return false;
    }

    if (filtroTexto.trim()) {
      const q = filtroTexto.trim().toLowerCase();
      const texto = [
        ac.folio_codigo,
        ac.folio,
        ac.area,
        ac.proceso,
        ac.origen,
        ac.numero_auditoria,
        ac.descripcion_no_conformidad_original,
        ac.descripcion_no_conformidad_final,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!texto.includes(q)) return false;
    }

    return true;
  });

  // Desde el buscador global: abrir directo la AC elegida o la pestaña de reportes de corrección.
  useEffect(() => {
    let idAc = null; let idRc = null;
    try {
      idAc = sessionStorage.getItem('sgc-abrir-ac'); sessionStorage.removeItem('sgc-abrir-ac');
      idRc = sessionStorage.getItem('sgc-abrir-rc'); sessionStorage.removeItem('sgc-abrir-rc');
    } catch { /* sin almacenamiento */ }
    if (idRc) setPestana('rc');
    const ac = idAc && (accionesCorrectivas || []).find((a) => String(a.id) === idAc);
    if (ac) handleVer(ac);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleVer = (ac) => {
    setForm(ac); 
    // Cargar equipo
    if (ac.equipo_json) {
      try { setEquipo(JSON.parse(ac.equipo_json)); } catch(e) { 
        if (ac.equipo && Array.isArray(ac.equipo)) setEquipo(ac.equipo);
      }
    } else if (ac.equipo && Array.isArray(ac.equipo)) {
      setEquipo(ac.equipo);
    } else {
      setEquipo([{ id: 1, nombre: ac.responsable_actividad_inmediata || '', puesto: '', area: ac.area || '', rol: 'Responsable principal', es_responsable_principal: true, firma_digital: '' }]);
    }
    
    // Cargar causas
    if (ac.causas_json) {
      try { setCausas(JSON.parse(ac.causas_json)); } catch(e) { 
        if (ac.causa) setCausas([{ id: 1, numero: 1, causa: ac.causa, puntuacion_sugerida: 0, porcentaje_sugerido: 0, es_causa_principal: true }]);
      }
    } else if (ac.causa) {
      setCausas([{ id: 1, numero: 1, causa: ac.causa, puntuacion_sugerida: 0, porcentaje_sugerido: 0, es_causa_principal: true }]);
    }
    
    // Cargar actividades
    let acts = [];
    if (ac.actividades_json) {
      try { 
        const parsed = JSON.parse(ac.actividades_json);
        if (Array.isArray(parsed)) acts = parsed;
        else if (parsed.actividades_correctivas) acts = parsed.actividades_correctivas;
        else if (parsed.actividad) acts = [parsed];
      } catch(e) { console.log('Error parse:', e); }
    }
    if (acts.length === 0 && ac.actividades && Array.isArray(ac.actividades)) {
      acts = ac.actividades;
    }
    if (acts.length === 0 && ac.actividad_inmediata) {
      acts = [{ id: 1, actividad: ac.actividad_inmediata, responsable: ac.responsable_actividad_inmediata || '', indicador_progreso: '', fecha_termino_sugerida: ac.fecha_actividad_inmediata || '', evidencia_esperada: '' }];
    }
    
    setActividades(acts.length > 0 ? acts : []);
    setVista('ver'); 
    setStep(1);
  };

  const filtrosActivosCount = [filtroAnio, filtroEstado !== 'GRUPO_ABIERTOS' && filtroEstado, filtroOrigen, filtroVencimiento, filtroArea].filter(Boolean).length;

  const pag = usePaginado(accionesFiltradas);
  return (
    <div className="space-y-3 animate-fade-in-up">
      {/* Encabezado compacto */}
      <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-200/80">
        <div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
              Control de Acciones Correctivas
            </h2>
            <span className="text-[10px] font-mono font-bold text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded border border-sky-200/70">
              OOMRSC-20
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5 hidden sm:block">
            Gestión y trazabilidad de no conformidades bajo ISO 9001:2015
          </p>
        </div>
        <button onClick={() => { resetForm(); setVista('nuevo'); }}
          className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0B192C] hover:bg-[#152e4d] text-white rounded-lg text-xs font-bold shadow-xs transition-all hover:scale-[1.01]">
          <span>+</span> Nueva Acción
        </button>
      </div>
      
      {/* Pestañas: control oficial vs detectadas por abrir */}
      <div className="flex gap-1 p-1 bg-slate-100 rounded-xl w-full sm:w-fit">
        {[['control', 'En control', enControl.length], ['por_abrir', 'Por abrir', porAbrir.length], ['rc', 'Reportes de corrección', totalRC]].map(([id, texto, n]) => (
          <button key={id} onClick={() => setPestana(id)}
            className={`flex-1 sm:flex-none px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${pestana === id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>
            {texto} {n != null && <span className={`ml-1 px-1.5 py-0.5 rounded-md text-[10px] ${id === 'por_abrir' && n > 0 ? 'bg-amber-500 text-slate-950' : 'bg-slate-200 text-slate-700'}`}>{n}</span>}
          </button>
        ))}
      </div>

      {pestana === 'rc' ? (
        <div className="space-y-3">
          <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
            Reportes de corrección (RC) de los indicadores de bajo impacto fuera de meta. Las acciones correctivas generadas por indicadores están en <strong>En control</strong> con origen "Indicador".
          </p>
          <ReportesCorreccionPanel usuarioLogueado={usuarioLogueado} />
        </div>
      ) : pestana === 'por_abrir' ? (
        <PorAbrirPanel tipo="AC" registros={porAbrir} onVer={handleVer} setRegistros={setAccionesCorrectivas} />
      ) : (<>
      {/* ── FILTROS MÓVILES COMPACTOS (< md) ── */}
      <div className="md:hidden bg-white p-2.5 rounded-xl shadow-2xs border border-slate-200 space-y-2">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
            <input
              type="text"
              value={filtroTexto}
              onChange={(e) => setFiltroTexto(e.target.value)}
              placeholder="Buscar folio, área, proceso..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-1 focus:ring-sky-500 focus:bg-white outline-none"
            />
          </div>
          <button
            onClick={() => setMostrarFiltrosMobile(!mostrarFiltrosMobile)}
            className={`px-2.5 py-1.5 text-xs font-bold rounded-lg border transition-all flex items-center gap-1 shrink-0 ${
              mostrarFiltrosMobile || filtrosActivosCount > 0
                ? 'bg-sky-50 border-sky-300 text-sky-800'
                : 'bg-slate-50 border-slate-200 text-slate-600'
            }`}
          >
            <SlidersHorizontal size={13} />
            <span>Filtros</span>
            {filtrosActivosCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-sky-700 text-white text-[9px] flex items-center justify-center font-bold">
                {filtrosActivosCount}
              </span>
            )}
          </button>
        </div>

        {mostrarFiltrosMobile && (
          <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs animate-fade-in-down">
            <div className="col-span-2">
              <label className="block text-[10px] font-bold text-slate-500 mb-0.5">ÁREA</label>
              <select value={filtroArea} onChange={(e) => setFiltroArea(e.target.value)}
                className="w-full border border-slate-200 bg-slate-50 rounded-md p-1.5 text-xs">
                <option value="">Todas</option>
                {areasFiltro.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-0.5">AÑO</label>
              <select value={filtroAnio} onChange={(e) => setFiltroAnio(e.target.value)}
                className="w-full border border-slate-200 bg-slate-50 rounded-md p-1.5 text-xs">
                <option value="">Todos</option>
                {años.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-0.5">ESTADO</label>
              <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}
                className="w-full border border-slate-200 bg-slate-50 rounded-md p-1.5 text-xs">
                {FILTROS_ESTADO.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-0.5">VENCIMIENTO</label>
              <select value={filtroVencimiento} onChange={(e) => setFiltroVencimiento(e.target.value)}
                className="w-full border border-slate-200 bg-slate-50 rounded-md p-1.5 text-xs">
                <option value="">Todos</option>
                <option value="vencido">Vencidos</option>
                <option value="por_vencer">Por vencer</option>
                <option value="en_tiempo">En tiempo</option>
                <option value="sin_fecha">Sin fecha</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-0.5">ORIGEN</label>
              <select value={filtroOrigen} onChange={(e) => setFiltroOrigen(e.target.value)}
                className="w-full border border-slate-200 bg-slate-50 rounded-md p-1.5 text-xs">
                <option value="">Todos</option>
                {ORIGENES_AC.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            {filtrosActivosCount > 0 && (
              <div className="col-span-2 pt-1 flex justify-end">
                <button
                  onClick={() => { setFiltroAnio(''); setFiltroEstado('GRUPO_ABIERTOS'); setFiltroOrigen(''); setFiltroTexto(''); setFiltroVencimiento(''); setFiltroArea(''); }}
                  className="text-[11px] font-bold text-rose-600 flex items-center gap-1 hover:underline"
                >
                  <RotateCcw size={11} /> Limpiar todos los filtros
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── FILTROS ESCRITORIO (>= md) ── */}
      <div className="hidden md:block bg-white p-3.5 rounded-xl shadow-2xs border border-slate-200">
        <div className="flex flex-wrap gap-3 items-end">
          <div className="min-w-[200px] flex-1">
            <label className="block text-[11px] font-bold text-slate-500 mb-1">BUSCAR</label>
            <input
              type="text"
              value={filtroTexto}
              onChange={(e) => setFiltroTexto(e.target.value)}
              placeholder="Folio, área, proceso o descripción..."
              className="w-full border border-slate-200 bg-slate-50 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-sky-500 focus:bg-white outline-none transition-all"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">ÁREA</label>
            <select value={filtroArea} onChange={(e) => setFiltroArea(e.target.value)}
              className="border border-slate-200 bg-slate-50 rounded-lg px-2.5 py-1.5 text-xs outline-none max-w-[14rem]">
              <option value="">Todas</option>
              {areasFiltro.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">AÑO</label>
            <select value={filtroAnio} onChange={(e) => setFiltroAnio(e.target.value)}
              className="border border-slate-200 bg-slate-50 rounded-lg px-2.5 py-1.5 text-xs outline-none">
              <option value="">Todos</option>
              {años.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">ESTADO</label>
            <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}
              className="border border-slate-200 bg-slate-50 rounded-lg px-2.5 py-1.5 text-xs outline-none">
              {FILTROS_ESTADO.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">VENCIMIENTO</label>
            <select value={filtroVencimiento} onChange={(e) => setFiltroVencimiento(e.target.value)}
              className="border border-slate-200 bg-slate-50 rounded-lg px-2.5 py-1.5 text-xs outline-none">
              <option value="">Todos</option>
              <option value="vencido">Vencidos</option>
              <option value="por_vencer">Por vencer (≤15 días)</option>
              <option value="en_tiempo">En tiempo</option>
              <option value="sin_fecha">Sin fecha compromiso</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">ORIGEN</label>
            <select value={filtroOrigen} onChange={(e) => setFiltroOrigen(e.target.value)}
              className="border border-slate-200 bg-slate-50 rounded-lg px-2.5 py-1.5 text-xs outline-none">
              <option value="">Todos</option>
              {ORIGENES_AC.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
          {filtrosActivosCount > 0 && (
            <div>
              <button onClick={() => { setFiltroAnio(''); setFiltroEstado('GRUPO_ABIERTOS'); setFiltroOrigen(''); setFiltroTexto(''); setFiltroVencimiento(''); setFiltroArea(''); }}
                className="px-3 py-1.5 text-xs text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors">
                Limpiar
              </button>
            </div>
          )}
        </div>
      </div>
      
      {/* Conteo de registros */}
      <div className="flex items-center justify-between text-[11px] text-slate-500 px-1 font-medium">
        <span>Mostrando {accionesFiltradas.length} de {accionesCorrectivas.length} acciones</span>
      </div>

      {accionesFiltradas.length === 0 ? (
        <div className="text-center py-10 text-slate-500 bg-white rounded-xl border border-slate-200 p-6">
          <p className="text-3xl mb-2 opacity-50">📭</p>
          <p className="text-xs font-bold text-slate-700">No hay acciones correctivas con los filtros seleccionados</p>
          {filtroArea && (
            <button type="button" onClick={() => setFiltroArea('')} className="mt-3 px-3 py-1.5 text-xs font-bold text-sky-800 bg-sky-50 border border-sky-300 rounded-lg hover:bg-sky-100">
              Ver todas las áreas (ahora: {filtroArea})
            </button>
          )}
        </div>
      ) : (
        <>
          {/* ════════════════════════════════════════════════════════════
              VISTA ANGOSTA O CON ZOOM (< xl): TARJETAS CON TODAS LAS OPCIONES
              ════════════════════════════════════════════════════════════ */}
          <div className="xl:hidden grid gap-2.5 md:grid-cols-2">
            {pag.visibles.map((ac, idx) => {
              const venc = getVencimiento(ac);
              return (
                <div
                  key={ac.id || idx}
                  onClick={() => handleVer(ac)}
                  className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs hover:border-sky-300 active:bg-slate-50 transition-all cursor-pointer space-y-2"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-mono text-xs font-black text-sky-900 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                      {ac.folio_codigo || 'Borrador'}
                    </span>
                    <EtiquetaCambio registro={ac} />
                    <div className="flex items-center gap-1">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getEstadoColor(ac.estado)}`}>
                        {getEstadoLabel(ac.estado)}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${venc.color}`}>
                        {venc.label}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-bold text-slate-900 leading-snug line-clamp-1">
                      {ac.area || 'Sin área asignada'}
                    </h3>
                  </div>

                  {noConformidadDe(ac) && (
                    <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed bg-slate-50 p-2 rounded-lg border border-slate-100">
                      {noConformidadDe(ac)}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-500">
                    <span>Origen: <strong className="text-slate-700 font-semibold">{etiquetaOrigen(ac)}</strong></span>
                    <span>Fecha de cierre: <strong className="text-slate-700 font-semibold">{formatearFecha(ac.fecha_cierre || getFechaCompromiso(ac))}</strong></span>
                  </div>

                  {/* Mismas opciones que en la tabla: nada queda escondido con zoom o pantalla chica */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => handleVer(ac)} className="text-sky-800 bg-sky-50 hover:bg-sky-100 px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1">
                      <Eye size={12} /> Ver detalle
                    </button>
                    {moverFechas && !esCerrado(normalizarEstado(ac.estado)) && (
                      <button onClick={() => setFechaEdit({ ac, fecha: fechaISO(getFechaCompromiso(ac)) || '' })}
                        className="text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1">
                        <CalendarClock size={12} /> Cambiar fecha
                      </button>
                    )}
                    {esAdmin && (
                      <button onClick={() => setCorreoPara(ac)} className="text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1">
                        <Mail size={12} /> Correo
                      </button>
                    )}
                    {can(usuarioLogueado, 'eliminar') && (
                      <button onClick={() => eliminarAC(ac.id)} className="text-red-700 bg-red-50 hover:bg-red-100 px-2.5 py-1 rounded-md text-xs font-semibold ml-auto">
                        🗑️ Eliminar
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* ════════════════════════════════════════════════════════════
              VISTA ESCRITORIO (>= md): TABLA COMPLETA
              ════════════════════════════════════════════════════════════ */}
          <div className="hidden xl:block bg-white rounded-xl shadow-2xs border border-slate-200 overflow-hidden">
            <div>
              {/* Anchos fijos: "No conformidad" toma el resto; nada se sale de la pantalla */}
              <table className="w-full table-fixed text-xs text-left">
                <colgroup>
                  <col className="w-28" /><col className="w-36" /><col /><col className="w-32" />
                  <col className="w-32" /><col className="w-28" /><col className="w-28" /><col className="w-24" />
                </colgroup>
                <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="p-3 font-mono">Folio</th>
                    <th className="p-3">Área</th>
                    <th className="p-3">No conformidad</th>
                    <th className="p-3">Origen</th>
                    <th className="p-3">Estado</th>
                    <th className="p-3">Vencimiento</th>
                    <th className="p-3">Fecha de cierre</th>
                    <th className="p-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pag.visibles.map((ac, idx) => (
                    <tr key={ac.id || idx} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="p-3 font-mono text-xs font-semibold text-slate-700 break-words">
                        {ac.folio_codigo || 'Pendiente'}
                        <EtiquetaCambio registro={ac} />
                      </td>
                      <td className="p-3 text-slate-800 font-medium">{ac.area || '-'}</td>
                      <td className="p-3 text-slate-700" title={noConformidadDe(ac)}>
                        <span className="line-clamp-3">{noConformidadDe(ac) || '-'}</span>
                      </td>
                      <td className="p-3 text-[11px] leading-snug text-slate-500 break-words">{etiquetaOrigen(ac)}</td>
                      <td className="p-3">
                        <span className={`inline-block px-2 py-0.5 rounded-xl text-[11px] font-bold border ${getEstadoColor(ac.estado)}`}>
                          {getEstadoLabel(ac.estado)}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className={`inline-block px-2 py-0.5 rounded-xl text-[11px] font-bold border ${getVencimiento(ac).color}`}>
                          {getVencimiento(ac).label}
                        </span>
                      </td>
                      <td className="p-3 text-slate-500 font-medium">
                          <span className="inline-flex items-center gap-1.5">
                            <span title={`Apertura: ${formatearFecha(ac.fecha_apertura || ac.fecha_creacion_borrador)}`}>
                              {formatearFecha(ac.fecha_cierre || getFechaCompromiso(ac))}
                            </span>
                          </span>
                      </td>
                      <td className="p-3 text-center">
                        {/* Cuadro de 2×2: Ver · Fecha / Correo · Eliminar */}
                        <div className="grid grid-cols-2 gap-1 w-fit mx-auto">
                          <button onClick={() => handleVer(ac)} title="Ver detalle" aria-label={`Ver ${ac.folio_codigo || 'acción'}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-md transition-colors text-cyan-700 bg-cyan-50 hover:bg-cyan-100">
                            <Eye size={14} />
                          </button>
                          {moverFechas && !esCerrado(normalizarEstado(ac.estado)) && (
                            <button onClick={() => setFechaEdit({ ac, fecha: fechaISO(getFechaCompromiso(ac)) || '' })}
                              title="Cambiar fecha de cierre" aria-label="Cambiar fecha de cierre"
                              className="w-8 h-8 inline-flex items-center justify-center rounded-md transition-colors text-sky-700 bg-sky-50 hover:bg-sky-100">
                              <CalendarClock size={14} />
                            </button>
                          )}
                          {esAdmin && (
                            <button onClick={() => setCorreoPara(ac)} title="Mandar correo" aria-label="Mandar correo"
                              className="w-8 h-8 inline-flex items-center justify-center rounded-md transition-colors text-slate-600 bg-slate-100 hover:bg-slate-200">
                              <Mail size={14} />
                            </button>
                          )}
                          {can(usuarioLogueado, 'eliminar') && (
                            <button onClick={() => eliminarAC(ac.id)} title="Eliminar" aria-label="Eliminar"
                              className="w-8 h-8 inline-flex items-center justify-center rounded-md transition-colors text-red-600 bg-red-50 hover:bg-red-100">
                              🗑️
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="mt-3"><Paginacion pagina={pag.pagina} total={pag.total} porPagina={pag.porPagina} onCambiar={pag.setPagina} etiqueta="acciones" /></div>
        </>
      )}
      </>)}
      {fechaEdit && (
        <ModalBase isOpen onClose={() => setFechaEdit(null)} size="sm" closeOnBackdrop={false} icono={<CalendarClock size={20} />} bodyClassName="p-5 space-y-4"
          titulo="Cambiar fecha de cierre" subtitulo={`${fechaEdit.ac.folio_codigo || 'Acción correctiva'} · ${fechaEdit.ac.area || ''}`}
          footer={<>
            <button type="button" onClick={() => setFechaEdit(null)} className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg">Cancelar</button>
            <button type="button" disabled={!fechaEdit.fecha} onClick={() => guardarFecha(fechaEdit.ac)} className="px-3.5 py-2 text-xs font-bold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-40 rounded-lg">Guardar fecha</button>
          </>}>
          <dl className="text-xs bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
            <div className="flex gap-2"><dt className="font-bold text-slate-700">Fecha actual:</dt><dd className="text-slate-800">{formatearFecha(getFechaCompromiso(fechaEdit.ac))}</dd></div>
            <div className="text-slate-600">Ajuste del SGC: no cuenta como replanteo. Debe caer en día hábil (lunes a viernes).</div>
          </dl>
          <label className="block text-xs font-bold text-slate-700">Nueva fecha de cierre
            <CampoFecha envoltura="w-full mt-1" value={fechaEdit.fecha} autoFocus
              onChange={(e) => setFechaEdit({ ...fechaEdit, fecha: e.target.value })}
              onKeyDown={(e) => { if (e.key === 'Enter') guardarFecha(fechaEdit.ac); }}
              className="w-full p-2 border border-slate-300 rounded-lg text-sm font-normal" />
          </label>
        </ModalBase>
      )}
      <ModalCorreo abierto={Boolean(correoPara)} onClose={() => setCorreoPara(null)}
        inicial={correoPara ? correoInicial(correoPara) : {}} folio={correoPara?.folio_codigo || ''} />
    </div>
  );
}
