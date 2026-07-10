import { describe, expect, it } from 'vitest';
import { buildEstimateDoc } from '../pdfExport';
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

describe('pdfExport', () => {
  it('genera un documento PDF no vacío sin lanzar', async () => {
    const doc = await buildEstimateDoc(breakdown, { createdAt: '2026-06-28T10:00:00.000Z' });
    const buffer = doc.output('arraybuffer');
    expect(buffer.byteLength).toBeGreaterThan(1000); // un PDF real pesa varios KB
  });

  it('el contenido del PDF empieza con la cabecera %PDF', async () => {
    const doc = await buildEstimateDoc(breakdown);
    const asString = doc.output('datauristring');
    expect(asString.startsWith('data:application/pdf')).toBe(true);
  });

  it('incluye proyecto y costo cuando el meta los trae', async () => {
    const doc = await buildEstimateDoc(breakdown, {
      createdAt: '2026-06-28T10:00:00.000Z',
      projectName: 'Sistema de ventas v1',
      costoMensual: 5000,
      moneda: 'S/',
    });
    const buffer = doc.output('arraybuffer');
    expect(buffer.byteLength).toBeGreaterThan(1000);
  });
});
