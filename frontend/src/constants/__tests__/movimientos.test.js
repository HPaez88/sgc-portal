import { describe, it, expect } from 'vitest';
import { movimientoCoincide, movimientoCambioEstado } from '../movimientos';

const mov = { folio: 'AC#20/2026', descripcion: 'AC#20/2026: Solicitud de cierre → Revisión del auditor', detalles: 'Área: Recursos Humanos', usuario_nombre: 'Gladys Escobar', modulo: 'ACCIONES_CORRECTIVAS' };

describe('movimientoCoincide', () => {
  it('encuentra por número, folio, área y usuario sin importar acentos ni orden', () => {
    expect(movimientoCoincide(mov, '20/2026')).toBe(true);
    expect(movimientoCoincide(mov, 'recursos humanos')).toBe(true);
    expect(movimientoCoincide(mov, 'revision gladys')).toBe(true);
    expect(movimientoCoincide(mov, '')).toBe(true);
    expect(movimientoCoincide(mov, '21/2026')).toBe(false);
  });
});

describe('movimientoCambioEstado', () => {
  it('registra el cambio de estado con el auditor asignado', () => {
    const m = movimientoCambioEstado({ estado: 'SOLICITUD_CIERRE' }, { estado: 'REVISION_AUDITOR', folio_codigo: 'AC#20/2026', auditor_cierre: 'Irasema Moreno', area: 'RH' }, 'ACCIONES_CORRECTIVAS');
    expect(m.descripcion).toBe('AC#20/2026: Solicitud de cierre → Revisión del auditor · auditor: Irasema Moreno');
    expect(m.folio).toBe('AC#20/2026');
  });
  it('no registra si el estado no cambió o el registro es nuevo', () => {
    expect(movimientoCambioEstado({ estado: 'EN_SEGUIMIENTO' }, { estado: 'EN_SEGUIMIENTO' }, 'X')).toBeNull();
    expect(movimientoCambioEstado({}, { estado: 'BORRADOR' }, 'X')).toBeNull();
  });
});
