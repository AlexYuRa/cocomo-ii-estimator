import { describe, expect, it } from 'vitest';
import { calcularCosto, calcularF, calcularTDEV, estimateSchedule } from '../schedule';
import { estimate } from '../estimate';
import { EFFORT_MULTIPLIERS } from '../constants/effortMultipliers';
import { SCALE_FACTORS } from '../constants/scaleFactors';
import type {
  EffortMultiplierSelections,
  Rating,
  ScaleFactorSelections,
} from '../types';

function sf(r: Rating): ScaleFactorSelections {
  return Object.fromEntries(SCALE_FACTORS.map((s) => [s.key, r])) as ScaleFactorSelections;
}
function em(overrides: Partial<Record<string, Rating>> = {}): EffortMultiplierSelections {
  return Object.fromEntries(
    EFFORT_MULTIPLIERS.map((e) => [e.key, overrides[e.key] ?? 'N']),
  ) as EffortMultiplierSelections;
}

describe('fórmulas de cronograma', () => {
  it('calcularF = D + 0.2 × (E − B)', () => {
    // E = 1.2262, B = 0.91 → F = 0.28 + 0.2 × 0.3162 = 0.34324
    expect(calcularF(1.2262, 0.91)).toBeCloseTo(0.34324, 5);
  });

  it('calcularTDEV = C × PM_NS^F × (SCED%/100)', () => {
    expect(calcularTDEV(833.2, 0.34324, 100)).toBeCloseTo(36.9, 1);
  });

  it('calcularCosto = PM × costo mensual', () => {
    expect(calcularCosto(833.2, 5000)).toBeCloseTo(4_166_000, 5);
  });
});

describe('estimateSchedule (caso de validación)', () => {
  const breakdown = estimate({ ksloc: 100, scaleFactors: sf('VL'), effortMultipliers: em() });
  const schedule = estimateSchedule(breakdown);

  it('SCED Nominal → 100% y PM_NS = PM (valor SCED = 1.00)', () => {
    expect(schedule.scedRating).toBe('N');
    expect(schedule.scedPercent).toBe(100);
    expect(schedule.pmExcludingSced).toBeCloseTo(breakdown.PM, 6);
  });

  it('F ≈ 0.3432 y TDEV ≈ 36.9 meses', () => {
    expect(schedule.F).toBeCloseTo(0.34324, 4);
    expect(schedule.TDEV).toBeCloseTo(36.9, 0);
  });

  it('personal promedio = PM / TDEV ≈ 22.6', () => {
    expect(schedule.avgStaff).toBeCloseTo(breakdown.PM / schedule.TDEV, 6);
    expect(schedule.avgStaff).toBeGreaterThan(20);
    expect(schedule.avgStaff).toBeLessThan(25);
  });
});

describe('estimateSchedule con SCED comprimido', () => {
  it('SCED Muy Bajo: PM_NS excluye el EM 1.43 y SCED% = 75', () => {
    const breakdown = estimate({
      ksloc: 100,
      scaleFactors: sf('N'),
      effortMultipliers: em({ SCED: 'VL' }),
    });
    const schedule = estimateSchedule(breakdown);
    expect(schedule.scedRating).toBe('VL');
    expect(schedule.scedPercent).toBe(75);
    // PM incluye SCED=1.43; PM_NS lo retira
    expect(schedule.pmExcludingSced).toBeCloseTo(breakdown.PM / 1.43, 6);
  });
});
