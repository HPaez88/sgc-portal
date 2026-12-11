// Bitácora: búsqueda en todos los campos de un movimiento y registro automático de cambios de estado de AC/PM.

const sinAcentos = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** true si cada palabra buscada aparece en algún campo del movimiento (sin importar acentos ni mayúsculas). */
export function movimientoCoincide(mov, busqueda) {
  const palabras = sinAcentos(busqueda).split(/\s+/).filter(Boolean);
  if (!palabras.length) return true;
  const texto = sinAcentos([
    mov.folio, mov.descripcion, mov.detalles, mov.usuario_nombre, mov.usuario_email,
    mov.usuario_area, mov.usuario_rol, mov.modulo, mov.accion,
  ].join(' '));
  return palabras.every((p) => texto.includes(p));
}

const ETIQUETA = {
  BORRADOR: 'Borrador', PENDIENTE: 'Enviada al SGC', EN_REVISION: 'En revisión del SGC', RECHAZADO: 'Rechazada',
  EN_SEGUIMIENTO: 'En seguimiento',
  SOLICITUD_CIERRE: 'Solicitud de cierre', REVISION_AUDITOR: 'Revisión del auditor',
  CERRADO_EFECTIVO: 'Cerrada efectiva', CERRADO_NO_EFECTIVO: 'Cerrada no efectiva',
};
const etiqueta = (e) => ETIQUETA[e] || String(e || '').replace(/_/g, ' ').toLowerCase();

/**
 * Movimiento para la bitácora cuando un guardado cambia el estado de una AC/PM (solicitud de cierre, asignación de
 * auditor, dictamen, etc.). null si el estado no cambió o el registro es nuevo.
 */
export function movimientoCambioEstado(antes, despues, modulo) {
  if (!antes?.estado || !despues?.estado || antes.estado === despues.estado) return null;
  const folio = despues.folio_codigo || despues.folio || `#${despues.id}`;
  const auditor = despues.estado === 'REVISION_AUDITOR' && despues.auditor_cierre ? ` · auditor: ${despues.auditor_cierre}` : '';
  return {
    modulo,
    accion: 'CAMBIO_ESTADO',
    descripcion: `${folio}: ${etiqueta(antes.estado)} → ${etiqueta(despues.estado)}${auditor}`,
    detalles: `Área: ${despues.area || '-'}`,
    folio,
  };
}
