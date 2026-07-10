import { describe, expect, it } from 'vitest';
import { buildEstimateCsv } from '../csvExport';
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

describe('buildEstimateCsv', () => {
  it('contiene encabezado, los 22 drivers y el resultado', () => {
    const csv = buildEstimateCsv(breakdown, { createdAt: '2026-06-28T10:00:00.000Z' });
    const lines = csv.split('\r\n');
    expect(lines[0]).toBe('Sección;Concepto;Detalle;Valor');
    // 5 SF + 17 EM presentes
    for (const sf of SCALE_FACTORS) expect(csv).toContain(`Factores de Escala;${sf.key};`);
    for (const em of EFFORT_MULTIPLIERS)
      expect(csv).toContain(`Multiplicadores de Esfuerzo;${em.key};`);
    expect(csv).toContain(`Resultado;Esfuerzo PM;personas-mes;${breakdown.PM.toFixed(1)}`);
    expect(csv).toContain('Cronograma;TDEV;meses;');
  });

  it('incluye proyecto y costo cuando el meta los trae, y escapa el separador', () => {
    const csv = buildEstimateCsv(breakdown, {
      projectName: 'Proyecto; con punto y coma',
      costoMensual: 5000,
      moneda: 'S/',
    });
    expect(csv).toContain('"Proyecto; con punto y coma"'); // campo escapado
    expect(csv).toContain('Costo;Costo total;');
  });

  it('sin costo no emite la sección Costo', () => {
    const csv = buildEstimateCsv(breakdown, {});
    expect(csv).not.toContain('Costo;Costo total;');
  });
});
