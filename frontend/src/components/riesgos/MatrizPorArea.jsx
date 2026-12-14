// Matriz por área (quien ve todas): una sola lista de unidades con buscador y filtro por situación.
// Tabla de unidades; al abrir una se ve su matriz (MatrizArea) a lo ancho, con botón para volver. Cada registro se trabaja en ventana.
import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import Paginacion, { usePaginado } from '../common/Paginacion';
import MatrizArea from './MatrizArea';
import { ESTADOS_MATRIZ, nivelDe, faltante, idMatriz } from '../../constants/riesgos';
import { TIPOS_UNIDAD } from '../../constants/unidades';

const FILTROS = [
  ['CON_REGISTROS', 'Con registros'], ['ENVIADA', 'Por revisar'], ['OBSERVADA', 'Con observaciones'],
  ['ACEPTADA', 'Aceptadas'], ['SIN_INICIAR', 'Sin iniciar'], ['TODAS', 'Todas'],
];
const sinAcentos = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export default function MatrizPorArea({ areas, anio, riesgos, matrices, areaInicial, accionInicial, onAccionHecha, propsMatriz }) {
  const [abierta, setAbierta] = useState(areaInicial || null);
  // Se empieza por las unidades que ya tienen algo capturado; si no hay ninguna, por todas.
  const [filtro, setFiltro] = useState(() => (riesgos.some((r) => Number(r.anio) === Number(anio)) ? 'CON_REGISTROS' : 'TODAS'));
  const [busqueda, setBusqueda] = useState('');
  // "Dar de alta" desde Seguimiento abre directo la unidad elegida.
  useEffect(() => {
    if (!(accionInicial && areaInicial)) return;
    setAbierta(areaInicial); setFiltro('TODAS'); setBusqueda(areaInicial);
  }, [accionInicial, areaInicial]);

  const filas = useMemo(() => areas.map((a) => {
    const items = riesgos.filter((r) => r.area === a.nombre && Number(r.anio) === Number(anio));
    const m = matrices.find((x) => x.id === idMatriz(a.nombre, anio));
    return {
      area: a, items, m, estado: m?.estado || (items.length ? 'BORRADOR' : null),
      riesgos: items.filter((r) => r.tipo === 'Riesgo').length,
      oportunidades: items.filter((r) => r.tipo === 'Oportunidad').length,
      altos: items.filter((r) => r.tipo === 'Riesgo' && nivelDe(r)?.nivel === 'Alto').length,
      incompletos: items.filter((r) => faltante(r)).length,
    };
  }), [areas, riesgos, matrices, anio]);

  const pasa = (f, id) => (id === 'CON_REGISTROS' ? f.items.length > 0 : id === 'SIN_INICIAR' ? !f.estado : id === 'TODAS' ? true : f.estado === id);
  const q = sinAcentos(busqueda.trim());
  // La unidad abierta no desaparece aunque deje de cumplir el filtro (p. ej. al quitar su último registro).
  const visibles = filas.filter((f) => f.area.nombre === abierta || ((!q || sinAcentos(`${f.area.nombre} ${f.area.direccion}`).includes(q)) && pasa(f, filtro)))
    .sort((a, b) => (b.items.length > 0) - (a.items.length > 0) || a.area.nombre.localeCompare(b.area.nombre, 'es'));

  const pag = usePaginado(visibles);
  const unidad = abierta && filas.find((f) => f.area.nombre === abierta);
  if (unidad) {
    return (
      <div className="space-y-3">
        <button type="button" onClick={() => setAbierta(null)} className="inline-flex items-center gap-1 px-3 py-2 text-sm font-bold text-marca-azul-oscuro bg-white border border-slate-300 rounded-lg hover:bg-sky-50">
          <ChevronLeft size={16} /> Todas las unidades
        </button>
        <MatrizArea {...propsMatriz(unidad.area)} area={unidad.area.nombre} anio={anio} matriz={unidad.m}
          accionInicial={areaInicial === unidad.area.nombre ? accionInicial : null} onAccionHecha={onAccionHecha} />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-xl p-3">
        <label className="relative flex-1 min-w-[14rem]">
          <span className="sr-only">Buscar área o dirección</span>
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar área, subdirección o dirección…" className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-marca-azul/25 focus:border-marca-azul outline-none" />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {FILTROS.map(([id, texto]) => (
            <button key={id} type="button" aria-pressed={filtro === id} onClick={() => setFiltro(id)}
              className={`px-3 py-1.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 ${filtro === id ? 'bg-marca-azul-oscuro text-white border-marca-azul-oscuro' : 'bg-white text-slate-700 border-slate-200 hover:border-marca-azul'}`}>
              {texto}<span className={`text-[11px] font-extrabold ${filtro === id ? 'text-white/80' : 'text-slate-500'}`}>{filas.filter((f) => pasa(f, id)).length}</span>
            </button>
          ))}
        </div>
      </div>

      {visibles.length === 0 && <p className="text-sm text-slate-500 bg-white border border-dashed border-slate-300 rounded-xl p-8 text-center">Ninguna unidad coincide. Prueba con "Todas" o cambia la búsqueda.</p>}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">Matrices de riesgos y oportunidades por unidad, {anio}</caption>
          <thead className="bg-slate-100 text-slate-700 text-left text-xs uppercase tracking-wide">
            <tr>
              <th scope="col" className="px-3 py-2">Unidad</th>
              <th scope="col" className="px-3 py-2">Dirección</th>
              <th scope="col" className="px-3 py-2 text-center">Riesgos</th>
              <th scope="col" className="px-3 py-2 text-center">Oportunidades</th>
              <th scope="col" className="px-3 py-2 text-center">Altos</th>
              <th scope="col" className="px-3 py-2 text-center">Por completar</th>
              <th scope="col" className="px-3 py-2">Situación</th>
              <th scope="col" className="px-3 py-2 text-right"><span className="sr-only">Abrir</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pag.visibles.map((f) => (
              <tr key={f.area.nombre} onClick={() => setAbierta(f.area.nombre)} className="hover:bg-sky-50/60 cursor-pointer">
                <td className="px-3 py-2.5">
                  <span className="block font-bold text-slate-900">{f.area.nombre}</span>
                  <span className="block text-xs font-semibold text-marca-azul-oscuro">{TIPOS_UNIDAD[f.area.tipo] || 'Área'}</span>
                </td>
                <td className="px-3 py-2.5 text-slate-700">{f.area.tipo === 'direccion' ? '—' : String(f.area.direccion || '').replace(/^Dir\.\s*/, 'Dirección ')}</td>
                <td className="px-3 py-2.5 text-center tabular-nums font-semibold">{f.riesgos || '—'}</td>
                <td className="px-3 py-2.5 text-center tabular-nums font-semibold">{f.oportunidades || '—'}</td>
                <td className="px-3 py-2.5 text-center">{f.altos ? <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-xs font-bold">{f.altos}</span> : '—'}</td>
                <td className="px-3 py-2.5 text-center">{f.incompletos ? <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold">{f.incompletos}</span> : '—'}</td>
                <td className="px-3 py-2.5">{f.estado
                  ? <span className={`px-2 py-0.5 rounded-full border text-xs font-bold whitespace-nowrap ${ESTADOS_MATRIZ[f.estado].color}`}>{ESTADOS_MATRIZ[f.estado].label}</span>
                  : <span className="px-2 py-0.5 rounded-full border border-slate-200 text-slate-600 text-xs font-bold whitespace-nowrap">Sin iniciar</span>}</td>
                <td className="px-3 py-2.5 text-right">
                  <button type="button" onClick={(e) => { e.stopPropagation(); setAbierta(f.area.nombre); }}
                    className="px-3 py-1.5 rounded-md text-xs font-bold text-white bg-marca-azul-oscuro hover:opacity-90 inline-flex items-center gap-1 whitespace-nowrap">
                    Abrir matriz <ChevronRight size={13} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Paginacion pagina={pag.pagina} total={pag.total} porPagina={pag.porPagina} onCambiar={pag.setPagina} etiqueta="unidades" />
    </div>
  );
}
