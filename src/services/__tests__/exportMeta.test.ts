import { describe, expect, it } from 'vitest';
import { exportFileName, hasCosto, resolveDate } from '../exportMeta';

describe('resolveDate', () => {
  it('acepta ISO string y Date; ante fecha inválida devuelve "ahora"', () => {
    expect(resolveDate({ createdAt: '2026-06-28T10:00:00.000Z' }).getUTCFullYear()).toBe(2026);
    expect(resolveDate({ createdAt: new Date(2025, 0, 15) }).getFullYear()).toBe(2025);
    const fallback = resolveDate({ createdAt: 'no-es-fecha' });
    expect(Number.isNaN(fallback.getTime())).toBe(false);
  });
});

describe('hasCosto', () => {
  it('solo acepta costos numéricos positivos', () => {
    expect(hasCosto({ costoMensual: 5000 })).toBe(true);
    expect(hasCosto({ costoMensual: 0 })).toBe(false);
    expect(hasCosto({ costoMensual: -1 })).toBe(false);
    expect(hasCosto({})).toBe(false);
  });
});

describe('exportFileName', () => {
  const meta = { createdAt: '2026-06-28T10:05:00', projectName: 'Sistema de Ventas v1' };

  it('incluye slug del proyecto (sin tildes ni símbolos) y timestamp', () => {
    const name = exportFileName(meta, 'pdf');
    expect(name).toMatch(/^cocomo-ii-sistema-de-ventas-v1-\d{8}-\d{4}\.pdf$/);
  });

  it('sin nombre de proyecto omite el slug', () => {
    const name = exportFileName({ createdAt: meta.createdAt }, 'csv');
    expect(name).toMatch(/^cocomo-ii-\d{8}-\d{4}\.csv$/);
  });

  it('normaliza tildes y caracteres especiales', () => {
    const name = exportFileName({ ...meta, projectName: 'Gestión Académica (v2)' }, 'xlsx');
    expect(name).toContain('gestion-academica-v2');
  });
});
