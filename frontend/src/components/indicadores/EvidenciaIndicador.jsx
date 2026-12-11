// Evidencia del resultado mensual de un indicador: PDF, PowerPoint, Excel o foto. El servidor convierte a PDF lo que no
// lo es, lo comprime y lo guarda; aquí solo queda {archivo_id, nombre, kb} en el resultado.
import React, { useState } from 'react';
import { FileUp, FileText, X, Loader2 } from 'lucide-react';
import { subirArchivo, urlArchivo } from '../../services/archivosService';

const ACEPTA = '.pdf,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png,.webp';
const MAX_MB = 60;

export default function EvidenciaIndicador({ evidencia, referencia, onCambio, soloLectura = false }) {
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState('');

  const subir = async (file) => {
    if (!file) return;
    if (file.size > MAX_MB * 1024 * 1024) { setError(`El archivo excede ${MAX_MB} MB.`); return; }
    setError('');
    setSubiendo(true);
    const r = await subirArchivo(file, { entidad: 'indicador', referencia, descripcion: 'Evidencia del resultado del indicador' });
    setSubiendo(false);
    if (!r.ok) { setError(r.error?.message || 'No se pudo subir la evidencia.'); return; }
    onCambio({ archivo_id: r.data.id, nombre: r.data.nombre, kb: Math.max(1, Math.round(r.data.bytes / 1024)), kb_original: Math.round(r.data.bytes_original / 1024) });
  };

  if (evidencia?.archivo_id) {
    return (
      <div className="flex items-center gap-2 rounded-xl border-2 border-emerald-300 bg-emerald-50 px-3 py-2">
        <FileText size={18} className="text-emerald-700 shrink-0" />
        <a href={urlArchivo(evidencia.archivo_id)} target="_blank" rel="noopener noreferrer" className="flex-1 min-w-0 truncate text-sm font-semibold text-emerald-900 hover:underline">
          {evidencia.nombre}
        </a>
        <span className="text-xs text-emerald-800 tabular-nums">{evidencia.kb} KB</span>
        {!soloLectura && (
          <button type="button" onClick={() => onCambio(null)} aria-label="Quitar evidencia" className="p-1 rounded-md text-emerald-800 hover:bg-emerald-100"><X size={14} /></button>
        )}
      </div>
    );
  }
  if (soloLectura) return <p className="text-sm text-slate-500">Sin evidencia.</p>;
  return (
    <div className="space-y-1">
      <label className={`inline-flex items-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed text-sm font-bold cursor-pointer transition-colors ${
        subiendo ? 'border-slate-300 bg-white text-slate-700 cursor-wait' : 'border-sky-400 text-sky-800 bg-sky-50 hover:bg-sky-100'}`}>
        <input type="file" accept={ACEPTA} className="sr-only" disabled={subiendo}
          onClick={(e) => { e.target.value = null; }} onChange={(e) => subir(e.target.files?.[0])} />
        {subiendo ? <Loader2 size={16} className="animate-spin" /> : <FileUp size={16} />}
        {subiendo ? 'Convirtiendo a PDF y comprimiendo…' : 'Subir evidencia'}
      </label>
      <p className="text-xs text-slate-500">PDF, PowerPoint, Excel o foto (máx. {MAX_MB} MB). Se guarda como PDF comprimido.</p>
      {error && <p className="text-xs font-semibold text-rose-700" role="alert">{error}</p>}
    </div>
  );
}
