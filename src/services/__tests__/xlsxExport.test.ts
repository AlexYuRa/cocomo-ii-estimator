import { describe, expect, it } from 'vitest';
import { buildEstimateWorkbook } from '../xlsxExport';
import { estimate } from '../../cocomo-engine';
import { EFFORT_MULTIPLIERS } from '../../cocomo-engine/constants/effortMultipliers';
import { SCALE_FACTORS } from '../../cocomo-engine/constants/scaleFactors';
import type {
  EffortMultiplierSelections,
  Rating,
  ScaleFactorSelections,
} from '../../cocomo-engine';

const breakdown = estimate({
  ksloc: 100,
  scaleFactors: Object.fromEntries(
    SCALE_FACTORS.map((sf) => [sf.key, 'VL' as Rating]),
  ) as ScaleFactorSelections,
  effortMultipliers: Object.fromEntries(
    EFFORT_MULTIPLIERS.map((em) => [em.key, 'N' as Rating]),
  ) as EffortMultiplierSelections,
});

describe('buildEstimateWorkbook', () => {
  it('crea las 4 hojas con las filas esperadas', async () => {
    const wb = await buildEstimateWorkbook(breakdown, {
      createdAt: '2026-06-28T10:00:00.000Z',
      projectName: 'Demo',
      costoMensual: 5000,
      moneda: 'S/',
    });
    expect(wb.worksheets.map((ws) => ws.name)).toEqual([
      'Resumen',
      'Factores de Escala',
      'Multiplicadores',
      'Cronograma y Costo',
    ]);
    // Factores: encabezado + 5 drivers + total
    expect(wb.getWorksheet('Factores de Escala')!.rowCount).toBe(1 + 5 + 1);
    // Multiplicadores: encabezado + 17 drivers + total
    expect(wb.getWorksheet('Multiplicadores')!.rowCount).toBe(1 + 17 + 1);
  });

  it('serializa a un buffer .xlsx no vacío', async () => {
    const wb = await buildEstimateWorkbook(breakdown);
    const buffer = await wb.xlsx.writeBuffer();
    expect(buffer.byteLength).toBeGreaterThan(2000);
  });
});
