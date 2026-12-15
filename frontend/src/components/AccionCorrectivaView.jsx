import { movimientoCambioEstado } from '../constants/movimientos';
import React, { useState } from 'react';
import { isSupabaseConfigured, supabase } from '../supabase';
import { useSGC } from '../SGCContext';
import AccionesLista from './acciones/AccionesLista';
import AccionesWizard from './acciones/AccionesWizard';
import AccionesDetalle from './acciones/AccionesDetalle';
import ModalConfirmacionEliminar from './common/ModalConfirmacionEliminar';
import { useToast } from './common/Toast';
import { useDialogos, Dialogos } from './common/Dialogos';
import ContenedorModal from './common/ContenedorModal';
import ModalBase from './common/ModalBase';
import ModalConfirmacionResponsabilidadHumana from './common/ModalConfirmacionResponsabilidadHumana';
import { ESTADOS_SGC, getEstadoColor, getEstadoLabel, can, getDireccionDeArea, puedeVerArea } from '../constants';
import { asignarFolio } from '../services/folioService';
import { motivoBloqueoCierre, fechaSeguimientoInicial, formatearFecha } from '../constants/workflow';
import { puedeCapturarArea } from '../constants/riesgos';
import BarraRegreso from './common/BarraRegreso';

export default function AccionCorrectivaView({ accionesCorrectivas, setAccionesCorrectivas, usuarios, puedeTodasAreas, areaUsuario, usuarioLogueado }) {
  const { registrarMovimiento, areasDetalle = [] } = useSGC();
  const toast = useToast();
  const { confirmar, solicitar, props: propsDialogos } = useDialogos();
  const [vista, setVista] = useState('lista');
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [modalEliminar, setModalEliminar] = useState({ isOpen: false, item: null });
  const [modalConfirmarEnvio, setModalConfirmarEnvio] = useState(false);

  const [form, setForm] = useState({
    id: null,
    folio_numero: null,
    folio_codigo: 'Pendiente de aprobación',
    anio_folio: null,
    estado: 'BORRADOR',
    area: '',
    proceso: '',
    origen: '',
    numero_auditoria: '',
    descripcion_no_conformidad_original: '',
    comentarios_revision: '',
    descripcion_no_conformidad_ia: '',
    descripcion_no_conformidad_final: '',
    impacta_otros_procesos: 'NO',
    otros_procesos_afectados: '',
    accion_contenedora: '',
    actividad_inmediata: '',
    responsable_actividad_inmediata: '',
    fecha_actividad_inmediata: '',
    herramienta_analisis: 'Lluvia de ideas',
    requiere_actualizar_matriz_riesgos: 'NO',
    descripcion_riesgo_oportunidad: '',
    requiere_cambio_sgc: 'NO',
    fecha_creacion_borrador: new Date().toISOString(),
    fecha_generacion_ia: null,
    fecha_envio_sgc: null,
    fecha_aprobacion_sgc: null,
    fecha_apertura: null,
    fecha_cierre: null,
    usuario_solicitante: '',
    aprobado_por_sgc: '',
    auditor_cierre: '',
    resultado_cierre: '',
    evidencia_objetiva_revisada: '',
    conclusion_eficacia: '',
    clave_formato: 'OOMRSC-20',
    revision_formato: 'Rev. 18'
  });

  const [equipo, setEquipo] = useState([
    { id: 1, nombre: '', puesto: '', area: '', rol: 'Responsable principal', es_responsable_principal: true, firma_digital: '' }
  ]);

  const [causas, setCausas] = useState([
    { id: 1, numero: 1, causa: '', puntuacion_sugerida: 0, porcentaje_sugerido: 0, es_causa_principal: false },
    { id: 2, numero: 2, causa: '', puntuacion_sugerida: 0, porcentaje_sugerido: 0, es_causa_principal: false },
    { id: 3, numero: 3, causa: '', puntuacion_sugerida: 0, porcentaje_sugerido: 0, es_causa_principal: false },
    { id: 4, numero: 4, causa: '', puntuacion_sugerida: 0, porcentaje_sugerido: 0, es_causa_principal: false }
  ]);

  const [actividades, setActividades] = useState([]);

  const resetForm = () => {
    setForm({
      id: null, folio_numero: null, folio_codigo: 'Pendiente de aprobación', anio_folio: null,
      estado: 'BORRADOR', area: '', proceso: '', origen: '', numero_auditoria: '',
      descripcion_no_conformidad_original: '', descripcion_no_conformidad_ia: '', descripcion_no_conformidad_final: '',
      impacta_otros_procesos: 'NO', otros_procesos_afectados: '', accion_contenedora: '',
      actividad_inmediata: '', responsable_actividad_inmediata: '', fecha_actividad_inmediata: '',
      herramienta_analisis: 'Lluvia de ideas', requiere_actualizar_matriz_riesgos: 'NO', descripcion_riesgo_oportunidad: '',
      requiere_cambio_sgc: 'NO', fecha_creacion_borrador: new Date().toISOString(),
      fecha_generacion_ia: null, fecha_envio_sgc: null, fecha_aprobacion_sgc: null, fecha_apertura: null, fecha_cierre: null,
      usuario_solicitante: '', aprobado_por_sgc: '', auditor_cierre: '', resultado_cierre: '',
      evidencia_objetiva_revisada: '', conclusion_eficacia: '', clave_formato: 'OOMRSC-20', revision_formato: 'Rev. 18'
    });
    setEquipo([{ id: 1, nombre: '', puesto: '', area: '', rol: 'Responsable principal', es_responsable_principal: true, firma_digital: '' }]);
    setCausas([
      { id: 1, numero: 1, causa: '', puntuacion_sugerida: 0, porcentaje_sugerido: 0, es_causa_principal: false },
      { id: 2, numero: 2, causa: '', puntuacion_sugerida: 0, porcentaje_sugerido: 0, es_causa_principal: false },
      { id: 3, numero: 3, causa: '', puntuacion_sugerida: 0, porcentaje_sugerido: 0, es_causa_principal: false },
      { id: 4, numero: 4, causa: '', puntuacion_sugerida: 0, porcentaje_sugerido: 0, es_causa_principal: false }
    ]);
    setActividades([]);
    setStep(1);
    setError('');
    setMensaje('');
  };

  const guardarBorrador = async (overrideData = null, extra = {}) => {
    setLoading(true);
    setError('');

    const datosActuales = overrideData ? { ...form, ...overrideData } : form;

    if (!datosActuales.area) { setError('Selecciona el área'); setLoading(false); return; }
    if (!datosActuales.descripcion_no_conformidad_original) { setError('Describe la no conformidad'); setLoading(false); return; }

    const nuevoId = datosActuales.id || Date.now();

    const nuevo = {
      ...datosActuales,
      id: nuevoId,
      creado_por: datosActuales.creado_por || usuarioLogueado?.nombre || 'Usuario SGC',
      creador_email: datosActuales.creador_email || usuarioLogueado?.email || '',
      creador_area: datosActuales.creador_area || usuarioLogueado?.area || '',
      fecha_creacion_borrador: datosActuales.fecha_creacion_borrador || new Date().toISOString(),
      equipo_json: JSON.stringify(equipo),
      causas_json: JSON.stringify(causas),
      // Lo que está en pantalla manda; solo se usa el override cuando viene explícito (replanteos).
      actividades_json: overrideData?.actividades_json ?? JSON.stringify(actividades),
      ...extra,
    };

    // Todo cambio de estado (solicitud de cierre, auditor asignado, dictamen...) queda en la bitácora con quién lo hizo.
    const cambioEstado = movimientoCambioEstado(form, nuevo, 'ACCIONES_CORRECTIVAS');
    if (cambioEstado) registrarMovimiento?.(cambioEstado);

    // Guardado seguro: se parte de la versión más reciente de la lista (puede traer cambios de otros usuarios o del SGC).
    // Un cambio de flujo (override) solo aplica sus campos; el guardado del formulario aplica lo capturado en pantalla.
    setAccionesCorrectivas((prev) => {
      const lista = prev || [];
      const vigente = lista.find((ac) => ac.id === nuevoId);
      if (!vigente) return [...lista, nuevo];
      const final = overrideData
        ? { ...vigente, ...overrideData, actividades_json: overrideData.actividades_json ?? vigente.actividades_json ?? nuevo.actividades_json }
        : { ...vigente, ...nuevo };
      return lista.map((ac) => (ac.id === nuevoId ? final : ac));
    });

    try {
      if (!isSupabaseConfigured || !supabase) {
        setMensaje('Borrador guardado exitosamente');
      } else {
        const { error } = await supabase.from('acciones_correctivas').upsert({
          ...nuevo,
          equipo_json: JSON.stringify(equipo),
          causas_json: JSON.stringify(causas),
          actividades_json: JSON.stringify(actividades),
          updated_at: new Date().toISOString()
        }, { onConflict: 'id' });

        if (error) setMensaje('Borrador guardado exitosamente (modo offline)');
        else setMensaje('Guardado exitosamente');
      }
    } catch (e) {
      setMensaje('⚠️ Borrador guardado exitosamente');
    }

    setForm({ ...datosActuales, ...extra, id: nuevoId });
    setLoading(false);
    setTimeout(() => setMensaje(''), 3000);
  };

  const eliminarAC = (id) => {
    const ac = accionesCorrectivas.find(a => a.id === id);
    if (!ac) return;
    setModalEliminar({ isOpen: true, item: ac });
  };

  const ejecutarEliminarAC = async (motivo) => {
    const ac = modalEliminar.item;
    if (!ac) return;
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        await supabase.from('acciones_correctivas').delete().eq('id', ac.id);
      }
    } catch (e) {
      console.warn('Delete skipped in Supabase:', e);
    }
    setAccionesCorrectivas(accionesCorrectivas.filter(item => item.id !== ac.id));

    // Registrar en Bitácora oficial de auditoría
    registrarMovimiento({
      modulo: 'ACCIONES_CORRECTIVAS',
      accion: 'ELIMINACION',
      descripcion: `Eliminación permanente de Acción Correctiva ${ac.folio_sgc || `#${ac.id}`}`,
      detalles: `Motivo: ${motivo} | Proceso: ${ac.proceso || 'N/A'} | Área: ${ac.area || 'N/A'}`,
      folio: ac.folio_sgc || `AC-${ac.id}`
    });

    setLoading(false);
    setMensaje('🗑️ Acción Correctiva eliminada permanentemente y registrada en bitácora');
    setModalEliminar({ isOpen: false, item: null });
    setTimeout(() => setMensaje(''), 3500);
  };

  const enviarSGC = () => {
    if (!form.area?.trim()) {
      toast.warning('Debe seleccionar el Área responsable.');
      return;
    }
    if (!form.proceso?.trim()) {
      toast.warning('Debe seleccionar el Proceso afectado.');
      return;
    }
    if (!form.origen?.trim()) {
      toast.warning('Debe seleccionar el Origen de la no conformidad.');
      return;
    }
    if (/^auditor/i.test(form.origen || '') && !form.numero_auditoria?.trim()) {
      toast.warning('El Número de Auditoría es obligatorio cuando el origen es Auditoría.');
      return;
    }
    if (!form.descripcion_no_conformidad_original?.trim()) {
      toast.warning('Debe capturar la Descripción de la No Conformidad.');
      return;
    }
    if (!equipo || equipo.length < 3) {
      toast.warning('Se requiere un mínimo de 3 integrantes en el equipo de análisis.');
      return;
    }
    for (let i = 0; i < equipo.length; i++) {
      const m = equipo[i];
      if (!m.nombre?.trim() || !m.puesto?.trim() || !m.area?.trim() || !m.rol?.trim()) {
        toast.warning(`Todos los integrantes del equipo deben tener Nombre, Puesto, Área y Rol capturados (revisar integrante #${i + 1}).`);
        return;
      }
    }
    if (!equipo.some(m => m.es_responsable_principal)) {
      toast.warning('Debe designar a uno de los integrantes del equipo como Responsable Principal.');
      return;
    }
    if (!form.accion_contenedora?.trim()) {
      toast.warning('Debe capturar la Acción Inmediata de Contención.');
      return;
    }
    if (!form.responsable_actividad_inmediata?.trim()) {
      toast.warning('Debe asignar el Responsable de la acción inmediata.');
      return;
    }
    if (!form.fecha_actividad_inmediata?.trim()) {
      toast.warning('Debe indicar la Fecha de Ejecución de la acción inmediata.');
      return;
    }
    if (!causas || causas.length === 0 || causas.some(c => !c.causa?.trim())) {
      toast.warning('Todas las causas del análisis deben tener descripción capturada.');
      return;
    }
    if (!causas.some(c => c.es_causa_principal)) {
      toast.warning('Debe seleccionar cuál de las causas es la Causa Principal.');
      return;
    }
    if (!actividades || actividades.length === 0) {
      toast.warning('Debe registrar al menos una actividad correctiva.');
      return;
    }
    for (let i = 0; i < actividades.length; i++) {
      const act = actividades[i];
      if (!act.actividad?.trim() || !act.responsable?.trim() || !act.fecha_termino_sugerida?.trim() || !act.evidencia_esperada?.trim()) {
        toast.warning(`La actividad correctiva #${i + 1} debe tener capturados todos los datos: descripción, responsable, fecha compromiso y evidencia esperada.`);
        return;
      }
    }
    // Abrir modal de verificación y responsabilidad humana obligatoria (ISO 9001 § 10.2 & POL-TI-01)
    setModalConfirmarEnvio(true);
  };

  const handleConfirmarEnvioSGC = (ratificacionData) => {
    const cambios = {
      estado: 'EN_REVISION',
      fecha_envio_sgc: new Date().toISOString(),
      ratificacion_humana: true,
      ratificado_por: ratificacionData.ratificado_por,
      ratificado_email: ratificacionData.ratificado_email,
      fecha_ratificacion_humana: ratificacionData.fecha_ratificacion,
      declaracion_responsabilidad: ratificacionData.declaracion
    };
    setForm(f => ({ ...f, ...cambios }));
    guardarBorrador(cambios);
    setModalConfirmarEnvio(false);

    registrarMovimiento?.({
      modulo: 'ACCIONES_CORRECTIVAS',
      accion: 'ENVIO_SGC_RATIFICADO_HUMANO',
      descripcion: `Envío formal de Acción Correctiva ${form.folio_codigo || `AC#${form.id || 'Borrador'}`} a revisión SGC con supervisión humana validada (ISO § 10.2 & POL-TI-01)`,
      detalles: `Ratificado por: ${ratificacionData.ratificado_por} | Área: ${form.area} | Proceso: ${form.proceso} | Confirmación: CONFIRMAR`,
      folio: form.folio_codigo || `AC-${form.id || 'Borrador'}`
    });

    toast.success('Expediente ratificado y enviado a revisión del SGC exitosamente');
    setTimeout(() => { setVista('lista'); setMensaje('📤 Enviado a SGC para revisión con supervisión humana validada'); }, 600);
  };

  // El SGC puede corregir el contenido de un formato vigente sin cambiar su estado ni su folio.
  const editarFormatoSGC = (seccion = 1) => {
    registrarMovimiento({
      modulo: 'ACCIONES_CORRECTIVAS', accion: 'EDICION_SGC',
      descripcion: `Edición del formato ${form.folio_codigo || ''} (OOMRSC-20) por el SGC`,
      detalles: `Estado conservado: ${form.estado} | Área: ${form.area}`, folio: form.folio_codigo || ''
    });
    setStep(seccion);
    setVista('nuevo');
  };

  const aprobarSGC = async () => {
    let folioNumero, anio, folioCodigo;
    try { ({ numero: folioNumero, anio, codigo: folioCodigo } = await asignarFolio('AC')); } catch (e) { toast.error(e.message); return; }
    const cambios = {
      estado: 'EN_SEGUIMIENTO', folio_numero: folioNumero, folio_codigo: folioCodigo,
      anio_folio: anio, fecha_aprobacion_sgc: new Date().toISOString(), fecha_apertura: new Date().toISOString(),
      aprobado_por_sgc: usuarioLogueado?.nombre || 'Admin SGC',
      ...(fechaSeguimientoInicial({ actividades_json: JSON.stringify(actividades) }) ? { fecha_seguimiento: fechaSeguimientoInicial({ actividades_json: JSON.stringify(actividades) }) } : {}),
    };
    setForm(f => ({ ...f, ...cambios }));
    guardarBorrador(cambios);
    setTimeout(() => { setVista('lista'); setMensaje('✅ Folio asignado: ' + folioCodigo); }, 600);
  };

  const rechazarSGC = async () => {
    const { ok } = await confirmar({
      titulo: 'Rechazar Acción Correctiva',
      mensaje: 'La acción regresará al área responsable para que atienda las observaciones.',
      textoAceptar: 'Rechazar',
      peligro: true,
    });
    if (!ok) return;
    const { ok: okObs, valor: obs } = await solicitar({ titulo: 'Motivo del rechazo', etiqueta: 'Observaciones para el área responsable', textoAceptar: 'Rechazar y devolver', peligro: true, filas: 4 });
    if (!okObs || !obs?.trim()) return;
    const cambios = { estado: 'RECHAZADO', observaciones_sgc: obs.trim(), comentarios_revision: obs.trim() };
    setForm(f => ({ ...f, ...cambios }));
    guardarBorrador(cambios);
    setTimeout(() => { setVista('lista'); setMensaje('Acción rechazada y devuelta al área.'); }, 600);
  };

  const [mostrarModalAuditor, setMostrarModalAuditor] = useState(false);
  const [auditorSeleccionado, setAuditorSeleccionado] = useState('');
  const [modalDictamen, setModalDictamen] = useState({
    show: false,
    resultado: 'EFECTIVA',
    conclusion: '',
    evidenciaVerificada: ''
  });

  const auditoresDisponibles = usuarios.filter(u =>
    u.rol === 'Auditor' || u.rol === 'Admin' || u.rol === 'Super Admin'
  );

  const asignarAuditor = () => {
    setMostrarModalAuditor(true);
  };

  const confirmarAuditor = () => {
    if (!auditorSeleccionado) return;
    // Regla 2: sin evidencia en todas las actividades no pasa a revisión del auditor.
    const bloqueo = motivoBloqueoCierre(actividades);
    if (bloqueo) { toast.error(bloqueo); return; }
    const aud = usuarios.find(u => u.nombre === auditorSeleccionado || u.id === auditorSeleccionado);
    const nombreAuditor = aud?.nombre || auditorSeleccionado;
    const emailAuditor = aud?.email || '';

    const cambios = {
      estado: 'REVISION_AUDITOR',
      auditor_cierre: nombreAuditor,
      auditor_email: emailAuditor,
      fecha_asignacion_auditor: new Date().toISOString(),
      auditor_asignado_por: usuarioLogueado?.nombre || 'Usuario'
    };
    setForm(f => ({ ...f, ...cambios }));
    guardarBorrador(cambios);
    setMostrarModalAuditor(false);
    setAuditorSeleccionado('');
    setMensaje(`Auditor asignado: ${nombreAuditor}.`);
    setTimeout(() => { setVista('lista'); }, 700);
  };

  const solicitarCierre = async () => {
    const bloqueo = motivoBloqueoCierre(actividades);
    if (bloqueo) {
      setError(bloqueo);
      setMensaje('');
      toast.error(bloqueo);
      return;
    }
    const { ok } = await confirmar({
      titulo: 'Solicitar cierre de la Acción Correctiva',
      mensaje: 'El expediente se enviará formalmente al SGC para solicitar el cierre y la asignación de un auditor de eficacia.',
      textoAceptar: 'Enviar al SGC',
    });
    if (!ok) return;
    const cambios = {
      estado: 'SOLICITUD_CIERRE',
      fecha_solicitud_cierre: new Date().toISOString(),
      solicitante_cierre: usuarioLogueado?.nombre || 'Usuario'
    };
    setForm(f => ({ ...f, ...cambios }));
    guardarBorrador(cambios);
    setMensaje('🚀 Solicitud de cierre enviada al SGC. Esperando asignación de auditor.');
    setTimeout(() => { setVista('lista'); }, 700);
  };

  // Sin replanteos y vencida: el SGC la dictamina no eficaz y se rehace con nuevo enfoque y actividades.
  const abrirDictamenNoEficaz = () => {
    setModalDictamen({
      show: true,
      resultado: 'NO_EFECTIVA',
      destino: 'NUEVA_ACCION',
      conclusion: 'Se agotaron los 2 replanteos permitidos y la fecha final venció sin cumplirse. El SGC la dictamina NO EFICAZ; se rehace con nuevo enfoque y actividades.',
      evidenciaVerificada: form.evidencia_objetiva_revisada || ''
    });
  };

  const abrirModalDictamen = () => {
    setModalDictamen({
      show: true,
      resultado: 'EFECTIVA',
      conclusion: form.conclusion_eficacia || '',
      evidenciaVerificada: form.evidencia_objetiva_revisada || ''
    });
  };

  const confirmarDictamenAuditor = () => {
    if (!modalDictamen.conclusion || modalDictamen.conclusion.trim().length < 15) {
      toast.warning('Debe capturar una conclusión y justificación de al menos 15 caracteres.');
      return;
    }

    const esEfectiva = modalDictamen.resultado === 'EFECTIVA';
    if (esEfectiva) {
      const bloqueo = motivoBloqueoCierre(actividades);
      if (bloqueo) { toast.error(`No se puede cerrar como efectiva: ${bloqueo}`); return; }
    }
    let cambios = {};

    if (esEfectiva) {
      cambios = {
        estado: 'CERRADO_EFECTIVO',
        fecha_cierre: new Date().toISOString(),
        fecha_dictamen: new Date().toISOString(),
        dictaminado_por: usuarioLogueado?.nombre || 'Auditor',
        cerrado_por: usuarioLogueado?.nombre || 'Auditor',
        resultado_cierre: 'EFECTIVA',
        conclusion_eficacia: modalDictamen.conclusion.trim(),
        evidencia_objetiva_revisada: modalDictamen.evidenciaVerificada.trim()
      };
      setMensaje('✅ Acción dictaminada y cerrada como EFECTIVA');
    } else {
      // Regla SGC: un cierre NO efectivo se cierra; el auditor decide si se le da seguimiento con
      // una nueva acción correctiva (borrador ligado que el área analiza y el SGC aprueba con folio nuevo) o solo se cierra.
      if (!['NUEVA_ACCION', 'SOLO_CERRAR'].includes(modalDictamen.destino)) {
        toast.warning('Indique si se dará seguimiento con una nueva acción correctiva o solo se cierra como no efectiva.');
        return;
      }
      const historial = Array.isArray(form.historial_dictamenes) ? [...form.historial_dictamenes] : [];
      historial.push({
        fecha: new Date().toISOString(),
        auditor: usuarioLogueado?.nombre || form.auditor_cierre || 'Auditor',
        resultado: 'NO_EFECTIVA',
        destino: modalDictamen.destino,
        conclusion: modalDictamen.conclusion.trim()
      });
      const conSeguimiento = modalDictamen.destino === 'NUEVA_ACCION';
      const nueva = conSeguimiento ? {
          id: Date.now(),
          folio_codigo: 'Pendiente de aprobación', folio_numero: null, anio_folio: null,
          estado: 'BORRADOR',
          area: form.area, direccion: form.direccion, proceso: form.proceso,
          origen: 'Cierre no eficaz', numero_auditoria: form.folio_codigo || '',
          descripcion_no_conformidad_original: `Seguimiento por cierre NO EFECTIVO de ${form.folio_codigo}. ${form.descripcion_no_conformidad_final || form.descripcion_no_conformidad_original || ''}\n\nDictamen del auditor: ${modalDictamen.conclusion.trim()}`,
          descripcion_no_conformidad_ia: '', descripcion_no_conformidad_final: '',
          herramienta_analisis: 'Lluvia de ideas', impacta_otros_procesos: 'NO', requiere_actualizar_matriz_riesgos: 'NO', requiere_cambio_sgc: 'NO',
          accion_origen_folio: form.folio_codigo, accion_origen_id: form.id, origen_modulo: 'Auditoría de cierre', origen_referencia: form.folio_codigo, generado_por: 'SGC Portal',
          creado_por: usuarioLogueado?.nombre || 'Auditor', creador_email: usuarioLogueado?.email || '', creador_area: form.area,
          fecha_creacion_borrador: new Date().toISOString(),
          equipo_json: form.equipo_json || '[]', causas_json: '[]', actividades_json: '[]',
          clave_formato: 'OOMRSC-20', revision_formato: 'Rev. 18'
        } : null;

      cambios = {
        estado: 'CERRADO_NO_EFECTIVO',
        fecha_cierre: new Date().toISOString(),
        fecha_dictamen: new Date().toISOString(),
        dictaminado_por: usuarioLogueado?.nombre || 'Auditor',
        cerrado_por: usuarioLogueado?.nombre || 'Auditor',
        resultado_cierre: 'NO_EFECTIVA',
        decision_no_efectiva: modalDictamen.destino,
        accion_seguimiento_id: nueva ? nueva.id : null,
        conclusion_eficacia: modalDictamen.conclusion.trim(),
        evidencia_objetiva_revisada: modalDictamen.evidenciaVerificada.trim(),
        observaciones_auditor: modalDictamen.conclusion.trim(),
        historial_dictamenes: historial
      };

      if (nueva) {
        setTimeout(() => setAccionesCorrectivas(prev => [...prev, nueva]), 0);
        registrarMovimiento({
          modulo: 'ACCIONES_CORRECTIVAS', accion: 'SEGUIMIENTO_NO_EFECTIVA',
          descripcion: `Cierre NO EFECTIVO de ${form.folio_codigo} con seguimiento: se abre borrador ligado para el área ${form.area}`,
          detalles: `Auditor: ${usuarioLogueado?.nombre || 'Auditor'} | Conclusión: ${modalDictamen.conclusion.trim().slice(0, 200)}`,
          folio: form.folio_codigo || ''
        });
        setMensaje('🔁 Cerrada como NO EFECTIVA. Se abrió un borrador de seguimiento ligado para que el área haga un nuevo análisis.');
      } else {
        registrarMovimiento({
          modulo: 'ACCIONES_CORRECTIVAS', accion: 'CIERRE_NO_EFECTIVO',
          descripcion: `Cierre NO EFECTIVO de ${form.folio_codigo} sin acción de seguimiento`,
          detalles: `Auditor: ${usuarioLogueado?.nombre || 'Auditor'} | Conclusión: ${modalDictamen.conclusion.trim().slice(0, 200)}`,
          folio: form.folio_codigo || ''
        });
        setMensaje('⛔ Acción Correctiva cerrada como NO EFECTIVA, sin acción de seguimiento.');
      }
    }

    setForm(f => ({ ...f, ...cambios }));
    guardarBorrador(cambios);
    setModalDictamen({ show: false, resultado: 'EFECTIVA', conclusion: '', evidenciaVerificada: '', destino: '' });
    setTimeout(() => { setVista('lista'); }, 700);
  };

  // Lógica de replanteamiento de fechas límite por actividad (Máximo 2 replanteos)
  const solicitarReplanteoActividad = (index, { nuevaFecha, justificacion }) => {
    const act = actividades[index];
    const replanteosCount = act.replantamientos_count || 0;
    if (replanteosCount >= 2) {
      toast.warning('Esta actividad ya alcanzó el límite máximo de 2 replanteamientos de fecha permitidos.');
      return;
    }
    if (!nuevaFecha) {
      toast.warning('Debe especificar una nueva fecha de compromiso.');
      return;
    }
    if (!justificacion || justificacion.trim().length < 10) {
      toast.warning('Debe capturar una justificación de al menos 10 caracteres para el replanteamiento.');
      return;
    }

    const nuevasActividades = [...actividades];
    nuevasActividades[index] = {
      ...act,
      solicitud_replanteo: {
        fecha_original: act.fecha_termino_sugerida,
        nueva_fecha: nuevaFecha,
        justificacion: justificacion.trim(),
        solicitante: usuarioLogueado?.nombre || 'Responsable',
        solicitante_email: usuarioLogueado?.email || '',
        fecha_solicitud: new Date().toISOString(),
        intento_numero: replanteosCount + 1,
        estado: 'PENDIENTE'
      }
    };
    setActividades(nuevasActividades);
    guardarBorrador({ actividades_json: JSON.stringify(nuevasActividades) });
    setMensaje('⏳ Solicitud de replanteamiento de fecha enviada al SGC para su aprobación.');
  };

  const aprobarReplanteoActividad = (index) => {
    const act = actividades[index];
    if (!act.solicitud_replanteo) return;
    const req = act.solicitud_replanteo;
    const replanteosCount = (act.replantamientos_count || 0) + 1;
    const historial = Array.isArray(act.historial_replanteos) ? [...act.historial_replanteos] : [];
    historial.push({
      fecha_anterior: act.fecha_termino_sugerida,
      nueva_fecha: req.nueva_fecha,
      justificacion: req.justificacion,
      aprobado_por: usuarioLogueado?.nombre || 'SGC Admin',
      fecha_aprobacion: new Date().toISOString(),
      intento_numero: replanteosCount
    });

    const nuevasActividades = [...actividades];
    nuevasActividades[index] = {
      ...act,
      fecha_termino_sugerida: req.nueva_fecha,
      replantamientos_count: replanteosCount,
      historial_replanteos: historial,
      solicitud_replanteo: null
    };
    setActividades(nuevasActividades);
    guardarBorrador({ actividades_json: JSON.stringify(nuevasActividades) });
    setMensaje(`✓ Replanteo aprobado por SGC (${replanteosCount} de 2). Nueva fecha límite: ${formatearFecha(req.nueva_fecha)}`);
  };

  const rechazarReplanteoActividad = async (index) => {
    const { ok, valor: motivo } = await solicitar({
      titulo: 'Rechazar prórroga de fecha',
      etiqueta: 'Motivo del rechazo',
      placeholder: 'Indica por qué no procede la nueva fecha propuesta...',
      textoAceptar: 'Rechazar prórroga',
      peligro: true,
    });
    if (!ok || !motivo) return;
    const act = actividades[index];
    const nuevasActividades = [...actividades];
    nuevasActividades[index] = {
      ...act,
      solicitud_replanteo: null,
      ultimo_rechazo_replanteo: {
        motivo,
        rechazado_por: usuarioLogueado?.nombre || 'SGC Admin',
        fecha: new Date().toISOString()
      }
    };
    setActividades(nuevasActividades);
    guardarBorrador({ actividades_json: JSON.stringify(nuevasActividades) });
    setMensaje('✕ Solicitud de replanteamiento rechazada por el SGC.');
  };

  const getBotonesWorkflow = () => {
    const botones = [];
    const rol = usuarioLogueado?.rol || 'Usuario';
    const esAdmin = rol === 'Super Admin' || rol === 'Admin';
    const esAuditorAsignado = rol === 'Super Admin' || (usuarioLogueado?.nombre && form.auditor_cierre === usuarioLogueado.nombre);

    // Lógica para Administradores (SGC) viendo el detalle de un formato
    if (esAdmin && vista === 'ver') {
      if (form.estado === 'EN_REVISION') {
        botones.push(
          <button key="rechazar" onClick={rechazarSGC} className="px-5 py-2.5 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition-colors shadow-sm">
            ❌ Rechazar
          </button>,
          <button key="aprobar" onClick={aprobarSGC} className="px-5 py-2.5 bg-[#002855] text-white font-medium rounded-lg hover:bg-[#001f42] transition-colors shadow-sm">
            ✓ Aprobar y Asignar Folio
          </button>
        );
      } else if (form.estado === 'SOLICITUD_CIERRE') {
        botones.push(
          <button key="auditor_cierre" onClick={asignarAuditor} className="px-5 py-2.5 bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700 transition-colors shadow-sm flex items-center gap-2">
            <span>👤</span> Asignar Auditor de Cierre
          </button>
        );
      } else if (form.estado === 'EN_SEGUIMIENTO' || form.estado === 'APROBADO') {
        botones.push(
          ...[[1, 'Detección'], [2, 'Equipo'], [3, 'Análisis y actividades']].map(([n, t]) => (
            <button key={`editar_sgc_${n}`} onClick={() => editarFormatoSGC(n)} title={`Editar la sección ${n} del formato (SGC)`}
              className="px-4 py-2.5 bg-white border border-slate-300 text-slate-800 font-medium rounded-lg hover:bg-slate-50 hover:border-sky-500 transition-colors shadow-sm">
              ✏️ {t}
            </button>
          )),
          <button key="solicitar_cierre" onClick={solicitarCierre} className="px-5 py-2.5 bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700 transition-colors shadow-sm flex items-center gap-1.5">
            <span>🚀</span> Solicitar Cierre al SGC
          </button>
        );
      } else if (form.estado === 'REVISION_AUDITOR') {
        botones.push(
          <button key="dictaminar" onClick={abrirModalDictamen} className="px-5 py-2.5 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors shadow-sm flex items-center gap-2">
            <span>⚖️</span> Emitir Dictamen de Auditoría
          </button>
        );
      }
    } else {
      // Lógica para Usuarios Normales / Encargados / Auditores
      if (form.estado === 'BORRADOR' || form.estado === 'GENERADO_IA') {
        botones.push(
          <button key="enviar" onClick={enviarSGC} className="px-6 py-2.5 bg-[#002855] text-white font-medium rounded-lg hover:bg-[#001d40] transition-colors shadow-sm">
            📤 Enviar a SGC
          </button>
        );
      } else if (form.estado === 'EN_SEGUIMIENTO' || form.estado === 'APROBADO') {
        botones.push(
          <button key="solicitar_cierre" onClick={solicitarCierre} className="px-6 py-2.5 bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700 transition-colors shadow-sm flex items-center gap-2">
            <span>🚀</span> Solicitar Cierre al SGC
          </button>
        );
      } else if (form.estado === 'SOLICITUD_CIERRE') {
        botones.push(
          <div key="espera_auditor" className="px-4 py-2 bg-purple-50 text-purple-800 border border-purple-200 rounded-lg text-xs font-bold flex items-center gap-2">
            <span className="animate-spin text-sm">⏳</span> Solicitud enviada. En espera de asignación de auditor por SGC.
          </div>
        );
      } else if (form.estado === 'REVISION_AUDITOR' && (esAuditorAsignado || rol === 'Auditor')) {
        botones.push(
          <button key="dictaminar" onClick={abrirModalDictamen} className="px-5 py-2.5 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors shadow-sm flex items-center gap-2">
            <span>⚖️</span> Emitir Dictamen de Auditoría
          </button>
        );
      } else if (form.estado === 'RECHAZADO') {
        botones.push(
          <button key="corregir" onClick={() => {
            setForm(f => ({...f, estado: 'BORRADOR'}));
            setMensaje('Corrigiendo Borrador...');
          }} className="px-6 py-2.5 bg-amber-500 text-white font-medium rounded-lg hover:bg-amber-600 transition-colors shadow-sm">
            ✏️ Corregir y Re-enviar
          </button>
        );
      }
    }

    // Un cierre efectivo es definitivo. Un cierre no efectivo sin acción de seguimiento puede reabrirlo el SGC.
    if (form.estado === 'CERRADO_NO_EFECTIVO' && !form.accion_seguimiento_id) {
      if (esAdmin) {
        botones.push(
          <button key="reabrir" onClick={async () => {
            const { ok } = await confirmar({
              titulo: 'Reabrir Acción Correctiva',
              mensaje: 'La acción volverá a seguimiento. Se borra el dictamen de cierre y el auditor asignado.',
              textoAceptar: 'Reabrir',
            });
            if (ok) {
              const cambios = { estado: 'EN_SEGUIMIENTO', fecha_reapertura: new Date().toISOString(), reabierta_por: usuarioLogueado?.nombre || '',
                fecha_cierre: null, resultado_cierre: null, conclusion_eficacia: '', decision_no_efectiva: null, auditor_cierre: '', auditor_email: '', fecha_asignacion_auditor: null };
              setForm(f => ({...f, ...cambios}));
              guardarBorrador(cambios);
              setMensaje('🔓 Reabierta a Seguimiento');
            }
          }} className="px-6 py-2.5 bg-[#002855] text-white font-medium rounded-lg hover:bg-[#001f42] transition-colors shadow-sm">
            🔓 Reabrir Acción
          </button>
        );
      }
    }

    return <div className="flex gap-2 flex-wrap items-center">{botones}</div>;
  };

  // Renderizar la vista actual
  const modalConfirmarEnvioJSX = (
    <ModalConfirmacionResponsabilidadHumana
      isOpen={modalConfirmarEnvio}
      onClose={() => setModalConfirmarEnvio(false)}
      onConfirmar={handleConfirmarEnvioSGC}
      tipo="ACCION_CORRECTIVA"
      registro={form}
      equipo={equipo}
      actividades={actividades}
      causas={causas}
      usuarioLogueado={usuarioLogueado}
      loading={loading}
    />
  );

  if (vista === 'lista' || vista === 'nuevo') {
    return (
      <>
        {vista === 'nuevo' && (
        <ModalBase isOpen onClose={() => setVista('lista')} size="3xl" closeOnBackdrop={false} closeOnEscape={false} reiniciarScroll={step} bodyClassName="p-4 sm:p-6 bg-slate-50"
          titulo="Acción correctiva · OOMRSC-20"
          subtitulo={form.folio_codigo && form.folio_codigo !== 'Pendiente de aprobación' ? `Editando ${form.folio_codigo}` : 'Nuevo registro'}>
          <AccionesWizard 
            step={step}
            setStep={setStep}
            form={form}
            setForm={setForm}
            error={error}
            setError={setError}
            mensaje={mensaje}
            setMensaje={setMensaje}
            equipo={equipo}
            setEquipo={setEquipo}
            causas={causas}
            setCausas={setCausas}
            actividades={actividades}
            setActividades={setActividades}
            loading={loading}
            guardarBorrador={guardarBorrador}
            setVista={setVista}
            getBotonesWorkflow={getBotonesWorkflow}
            getEstadoColor={getEstadoColor}
            getEstadoLabel={getEstadoLabel}
          />
        </ModalBase>
        )}
        {modalConfirmarEnvioJSX}
        <ModalConfirmacionEliminar
          isOpen={modalEliminar.isOpen}
          onClose={() => setModalEliminar({ isOpen: false, item: null })}
          onConfirm={ejecutarEliminarAC}
          titulo="Eliminar Acción Correctiva"
          itemNombre={modalEliminar.item ? `${modalEliminar.item.folio_sgc || `#${modalEliminar.item.id}`} - ${modalEliminar.item.descripcion_no_conformidad_final || modalEliminar.item.descripcion_no_conformidad_original || 'Acción Correctiva'}` : ''}
          palabraRequerida="CONFIRMAR"
          descripcion="Esta acción es irreversible y eliminará definitivamente el registro del formato OOMRSC-20 y sus causas y actividades vinculadas."
          requiereMotivo={true}
        />
        <AccionesLista 
          accionesCorrectivas={accionesCorrectivas.filter((ac) => puedeVerArea(usuarioLogueado, ac.area) || puedeCapturarArea(usuarioLogueado, ac.area, areasDetalle))}
          setAccionesCorrectivas={setAccionesCorrectivas}
          setForm={setForm}
          setEquipo={setEquipo}
          setCausas={setCausas}
          setActividades={setActividades}
          setVista={setVista}
          setStep={setStep}
          resetForm={resetForm}
          eliminarAC={eliminarAC}
          usuarioLogueado={usuarioLogueado}
          getEstadoColor={getEstadoColor}
          getEstadoLabel={getEstadoLabel}
        />
      </>
    );
  }

  const modalAuditor = mostrarModalAuditor && (
    <ContenedorModal isOpen onClose={() => setMostrarModalAuditor(false)} size="2xl" anchoMaximo="max-w-[85vw] xl:max-w-[1000px]" backdropClassName="bg-black/60 backdrop-blur-sm">
      <div className="max-h-full overflow-y-auto bg-white rounded-2xl shadow-2xl p-6 sm:p-8 w-full border border-slate-200">
        <h3 className="text-xl font-bold text-[#002855] mb-2 flex items-center gap-2">
          <span className="text-2xl">👤</span> Asignar Auditor de Cierre
        </h3>
        <p className="text-sm text-slate-600 mb-5 leading-relaxed">
          Seleccione a un auditor oficial registrado en el portal. Al confirmar, el sistema emitirá la asignación y notificará al auditor por correo institucional para que revise el expediente y evidencias:
        </p>
        <select
          value={auditorSeleccionado}
          onChange={(e) => setAuditorSeleccionado(e.target.value)}
          className="w-full p-3.5 border-2 border-slate-200 rounded-xl focus:border-[#002855] outline-none text-sm font-medium transition-colors bg-slate-50/50"
        >
          <option value="">-- Seleccionar Auditor Registrado --</option>
          {auditoresDisponibles.map(u => (
            <option key={u.id} value={u.nombre}>
              {u.nombre} ({u.rol}) — {u.email || 'Sin correo'}
            </option>
          ))}
        </select>
        <div className="flex gap-3 mt-8 justify-end">
          <button onClick={() => { setMostrarModalAuditor(false); setAuditorSeleccionado(''); }} className="px-5 py-2.5 border border-slate-200 text-slate-700 font-medium rounded-xl hover:bg-slate-50 transition-colors">
            Cancelar
          </button>
          <button onClick={confirmarAuditor} disabled={!auditorSeleccionado} className="px-6 py-2.5 bg-[#002855] text-white font-medium rounded-xl hover:bg-[#001f42] transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-sm">
            ✓ Asignar y Notificar
          </button>
        </div>
        </div>
      </ContenedorModal>
  );

  const modalDictamenJSX = modalDictamen.show && (
    <ContenedorModal isOpen onClose={() => setModalDictamen({ ...modalDictamen, show: false })} size="3xl" anchoMaximo="max-w-[90vw] xl:max-w-[1250px]" backdropClassName="bg-black/60 backdrop-blur-sm">
      <div className="max-h-full overflow-y-auto bg-white rounded-2xl shadow-2xl p-6 sm:p-8 w-full border border-slate-200">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
          <div className="flex items-center gap-2">
            <span className="text-2xl">⚖️</span>
            <div>
              <h3 className="text-lg font-bold text-[#002855]">Dictamen de Auditoría de Cierre</h3>
              <p className="text-xs text-slate-500 font-medium">Evaluación de eficacia y cierre (ISO 9001:2015)</p>
            </div>
          </div>
          <button 
            onClick={() => setModalDictamen({ show: false, resultado: 'EFECTIVA', conclusion: '', evidenciaVerificada: '', destino: '' })}
            className="text-slate-400 hover:text-slate-600 text-lg font-bold p-1"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Resultado de la Evaluación <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setModalDictamen(d => ({ ...d, resultado: 'EFECTIVA' }))}
                className={`p-3 rounded-xl border-2 text-left transition-all ${
                  modalDictamen.resultado === 'EFECTIVA' 
                    ? 'border-emerald-500 bg-emerald-50/70 text-emerald-900 shadow-sm' 
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm">
                  <span>✅</span> Cierre Efectivo
                </div>
                <p className="text-xs mt-1 text-slate-500">
                  Las acciones eliminaron la causa raíz y las evidencias son suficientes y conformes.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setModalDictamen(d => ({ ...d, resultado: 'NO_EFECTIVA' }))}
                className={`p-3 rounded-xl border-2 text-left transition-all ${
                  modalDictamen.resultado === 'NO_EFECTIVA' 
                    ? 'border-amber-500 bg-amber-50/70 text-amber-900 shadow-sm' 
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm text-amber-800">
                  <span>❌</span> No Efectivo
                </div>
                <p className="text-xs mt-1 text-slate-500">
                  La causa no se eliminó o la evidencia no es suficiente. Se cierra como no efectiva.
                </p>
              </button>
            </div>
          </div>

          {modalDictamen.resultado === 'NO_EFECTIVA' && (
            <div className="p-3 rounded-xl border-2 border-amber-200 bg-amber-50/50">
              <p className="text-xs font-bold text-amber-900 uppercase tracking-wider mb-2">¿Qué sigue con este cierre no efectivo?</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  ['NUEVA_ACCION', '🔁 Dar seguimiento con una nueva acción correctiva', 'Se cierra esta y se abre un borrador ligado para que el área haga un nuevo análisis; el SGC le asigna folio nuevo.'],
                  ['SOLO_CERRAR', '⛔ Solo cerrar como no efectiva', 'Se cierra sin acción adicional. Queda registrado el dictamen.'],
                ].map(([valor, titulo, texto]) => (
                  <button key={valor} type="button" onClick={() => setModalDictamen(d => ({ ...d, destino: valor }))}
                    className={`p-2.5 rounded-lg border-2 text-left transition-all ${modalDictamen.destino === valor ? 'border-amber-500 bg-white shadow-sm' : 'border-slate-200 bg-white/70 hover:border-slate-300'}`}>
                    <div className="text-sm font-bold text-slate-900">{titulo}</div>
                    <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">{texto}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Evidencia Objetiva Verificada por el Auditor
            </label>
            <input
              type="text"
              value={modalDictamen.evidenciaVerificada}
              onChange={(e) => setModalDictamen(d => ({ ...d, evidenciaVerificada: e.target.value }))}
              placeholder="Ej. Bitácoras firmadas, reportes fotográficos, facturas, comprobantes..."
              className="w-full p-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-[#002855]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Conclusión y Comentarios del Auditor <span className="text-red-500">* (Obligatorio, mín. 15 caracteres)</span>
            </label>
            <textarea
              rows={4}
              value={modalDictamen.conclusion}
              onChange={(e) => setModalDictamen(d => ({ ...d, conclusion: e.target.value }))}
              placeholder={modalDictamen.resultado === 'EFECTIVA' 
                ? "Detalla por qué se considera que las acciones fueron eficaces y se previene la recurrencia..." 
                : "Describe detalladamente los hallazgos u omisiones por las cuales no es efectiva y qué debe corregir el área..."
              }
              className="w-full p-3 border border-slate-200 rounded-lg text-sm outline-none focus:border-[#002855] focus:ring-1 focus:ring-[#002855]"
            />
            <p className="text-xs text-slate-400 mt-1">
              {modalDictamen.conclusion.trim().length} / 15 caracteres requeridos
            </p>
          </div>
        </div>

        <div className="flex gap-3 mt-6 justify-end pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setModalDictamen({ show: false, resultado: 'EFECTIVA', conclusion: '', evidenciaVerificada: '', destino: '' })}
            className="px-5 py-2.5 border border-slate-200 text-slate-700 font-medium rounded-lg hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={confirmarDictamenAuditor}
            disabled={modalDictamen.conclusion.trim().length < 15}
            className={`px-5 py-2.5 text-white font-medium rounded-lg transition-colors shadow-sm disabled:opacity-40 disabled:cursor-not-allowed ${
              modalDictamen.resultado === 'EFECTIVA' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-amber-600 hover:bg-amber-700'
            }`}
          >
            {modalDictamen.resultado === 'EFECTIVA' ? 'Confirmar cierre efectivo' : 'Confirmar cierre NO efectivo'}
          </button>
        </div>
      </div>
    </ContenedorModal>
  );

  if (vista === 'ver') {
    return (
      <>
        <BarraRegreso onVolver={() => setVista('lista')} texto="Volver a Acciones Correctivas" detalle={form.folio_codigo || ''} />
        {(form.pendiente_formato === true || form.pendiente_formato === 'true') && (
          <p className="mb-3 rounded-lg border-2 border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-950">
            Registro precargado del Control 6: el formato está incompleto (equipo, análisis o actividades).
            {['Super Admin', 'Admin'].includes(usuarioLogueado?.rol) ? ' Usa los botones de edición por sección para completarlo.' : ' El SGC lo completará.'}
          </p>
        )}
        <Dialogos {...propsDialogos} />
        {modalConfirmarEnvioJSX}
        {modalAuditor}
        {modalDictamenJSX}
        <AccionesDetalle 
          abrirDictamenNoEficaz={abrirDictamenNoEficaz}
          form={form}
          setForm={setForm}
          equipo={equipo}
          causas={causas}
          actividades={actividades}
          setActividades={setActividades}
          setVista={setVista}
          getBotonesWorkflow={getBotonesWorkflow}
          getEstadoColor={getEstadoColor}
          getEstadoLabel={getEstadoLabel}
          guardarBorrador={guardarBorrador}
          setError={setError}
          mensaje={mensaje}
          setMensaje={setMensaje}
          usuarioLogueado={usuarioLogueado}
          usuarios={usuarios}
          solicitarReplanteoActividad={solicitarReplanteoActividad}
          aprobarReplanteoActividad={aprobarReplanteoActividad}
          rechazarReplanteoActividad={rechazarReplanteoActividad}
        />
      </>
    );
  }

  return null;
}
