// Evidencia adicional durante la revisión del auditor (AC y PM): el auditor deja una nota y se avisa por correo al área;
// el área agrega la evidencia y avisa al auditor. El servidor registra la solicitud y elige a quién avisar.
import React, { useState } from 'react';
import { FileSearch, Send, CheckCircle2 } from 'lucide-react';
import { api } from '../../services/apiClient';
import { useSGC } from '../../SGCContext';
import { useToast } from './Toast';
import { formatearFecha } from '../../constants/workflow';

const ROLES_SGC = ['Super Admin', 'Admin'];

export default function SolicitudEvidencia({ tipo, form, setForm, usuarioLogueado }) {
  const toast = useToast();
  const { setAccionesCorrectivas, setPlanesMejora, registrarMovimiento } = useSGC();
  const [escribiendo, setEscribiendo] = useState(false);
  const [nota, setNota] = useState('');
  const [enviando, setEnviando] = useState(false);

  const sols = Array.isArray(form.solicitudes_evidencia) ? form.solicitudes_evidencia : [];
  const enRevision = form.estado === 'REVISION_AUDITOR';
  if (!enRevision && sols.length === 0) return null;

  const abierta = sols.length > 0 && !sols[sols.length - 1].atendida_fecha;
  const rol = usuarioLogueado?.rol;
  const esAuditor = ROLES_SGC.includes(rol) || (usuarioLogueado?.email && usuarioLogueado.email.toLowerCase() === String(form.auditor_email || '').toLowerCase())
    || (usuarioLogueado?.nombre && usuarioLogueado.nombre === form.auditor_cierre);
  const folio = form.folio_codigo || form.folio || `#${form.id}`;

  const enviar = async (accion) => {
    setEnviando(true);
    const r = await api.post('/api/v1/notificaciones/evidencia', { tipo, id: String(form.id), accion, nota: nota.trim() });
    setEnviando(false);
    if (!r.ok) { toast.error(r.error?.message || 'No se pudo registrar.'); return; }
    const reg = r.data.registro;
    setForm((f) => ({ ...f, solicitudes_evidencia: reg.solicitudes_evidencia, evidencia_solicitada: reg.evidencia_solicitada }));
    const setLista = tipo === 'AC' ? setAccionesCorrectivas : setPlanesMejora;
    setLista?.((prev) => (prev || []).map((x) => (String(x.id) === String(reg.id) ? { ...x, solicitudes_evidencia: reg.solicitudes_evidencia, evidencia_solicitada: reg.evidencia_solicitada } : x)));
    registrarMovimiento?.({
      modulo: tipo === 'AC' ? 'ACCIONES_CORRECTIVAS' : 'PLANES_MEJORA', accion: accion === 'solicitar' ? 'SOLICITUD_EVIDENCIA' : 'EVIDENCIA_ATENDIDA', folio,
      descripcion: accion === 'solicitar' ? `${folio}: el auditor solicita evidencia adicional` : `${folio}: el área agregó la evidencia solicitada`,
      detalles: accion === 'solicitar' ? nota.trim() : '',
    });
    setNota(''); setEscribiendo(false);
    if (r.data.enviado) toast.exito(`Registrado y avisado por correo a ${r.data.destinatarios.join(', ')}.`);
    else toast.warning(`Quedó registrado en el portal, pero no se envió el correo: ${r.data.error || 'sin destinatario'}.`);
  };

  return (
    <section className="bg-white p-5 rounded-xl shadow-sm border-2 border-violet-200 space-y-3">
      <h3 className="font-bold text-violet-950 flex items-center gap-2"><FileSearch size={18} /> Evidencia adicional solicitada por el auditor</h3>
      {sols.length === 0 && <p className="text-sm text-slate-600">El auditor no ha pedido evidencia adicional.</p>}
      <ol className="space-y-2">
        {sols.map((s, i) => (
          <li key={i} className={`rounded-lg border px-3 py-2 text-sm ${s.atendida_fecha ? 'border-emerald-200 bg-emerald-50' : 'border-violet-300 bg-violet-50'}`}>
            <p className="whitespace-pre-wrap text-slate-900">{s.nota}</p>
            <p className="text-xs text-slate-600 mt-1">Solicitó: <strong>{s.por}</strong> · {formatearFecha(s.fecha)}
              {s.atendida_fecha
                ? <> · <span className="text-emerald-800 font-semibold">Atendida por {s.atendida_por} · {formatearFecha(s.atendida_fecha)}</span></>
                : <> · <span className="text-violet-800 font-semibold">Pendiente: el área puede agregar evidencia</span></>}
            </p>
          </li>
        ))}
      </ol>

      {enRevision && esAuditor && !abierta && (escribiendo ? (
        <div className="space-y-2">
          <label htmlFor="nota-evidencia" className="block text-xs font-bold text-slate-800">¿Qué evidencia falta? (se le envía al área por correo)</label>
          <textarea id="nota-evidencia" rows={3} value={nota} onChange={(e) => setNota(e.target.value)} maxLength={2000}
            placeholder="Ej.: falta la lista de asistencia de la capacitación de la actividad 2."
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-violet-300 outline-none" />
          <div className="flex gap-2">
            <button type="button" disabled={enviando || nota.trim().length < 10} onClick={() => enviar('solicitar')}
              className="px-4 py-2 text-sm font-bold text-white bg-violet-700 rounded-lg hover:bg-violet-800 disabled:opacity-40 inline-flex items-center gap-1.5">
              <Send size={14} /> {enviando ? 'Enviando…' : 'Solicitar y avisar al área'}
            </button>
            <button type="button" onClick={() => { setEscribiendo(false); setNota(''); }} className="px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 rounded-lg">Cancelar</button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setEscribiendo(true)} className="px-4 py-2 text-sm font-bold text-violet-900 bg-violet-50 border-2 border-violet-300 rounded-lg hover:bg-violet-100 inline-flex items-center gap-1.5">
          <FileSearch size={15} /> Solicitar más evidencia
        </button>
      ))}

      {enRevision && abierta && (
        <button type="button" disabled={enviando} onClick={() => enviar('atender')}
          className="px-4 py-2 text-sm font-bold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-40 inline-flex items-center gap-1.5">
          <CheckCircle2 size={15} /> {enviando ? 'Enviando…' : 'Ya agregué la evidencia: avisar al auditor'}
        </button>
      )}
    </section>
  );
}
