import { describe, expect, it } from 'vitest';
import { estimate } from '../estimate';
import { EFFORT_MULTIPLIERS } from '../constants/effortMultipliers';
import { SCALE_FACTORS } from '../constants/scaleFactors';
import type {
  EffortMultiplierSelections,
  Rating,
  ScaleFactorSelections,
} from '../types';

/** Asigna el mismo nivel a los 5 Factores de Escala. */
function allScaleFactors(rating: Rating): ScaleFactorSelections {
  return Object.fromEntries(
    SCALE_FACTORS.map((sf) => [sf.key, rating]),
  ) as ScaleFactorSelections;
}

/** Asigna el mismo nivel a los 17 Multiplicadores de Esfuerzo. */
function allEffortMultipliers(rating: Rating): EffortMultiplierSelections {
  return Object.fromEntries(
    EFFORT_MULTIPLIERS.map((em) => [em.key, rating]),
  ) as EffortMultiplierSelections;
}

/**
 * CASO DE ACEPTACIÓN OFICIAL (criterio que bloquea el avance a la UI).
 *
 *   - 5 Factores de Escala en "Muy Bajo" (VL)  → ΣSF = 31.62
 *   - E = 0.91 + 0.01 × 31.62 = 1.2262
 *   - KSLOC = 100, EAF = 1 (los 17 EM en Nominal)
 *   - PM = 2.94 × 100^1.2262 × 1 ≈ 833 personas-mes
 *
 * Nota: la cifra "≈ 832 PM" del enunciado es el valor redondeado de manual;
 * la matemática exacta del modelo da ≈ 833.2 PM. El test verifica el valor
 * real del motor y comprueba que cae en la banda esperada (~832).
 */
describe('Caso de aceptación COCOMO II', () => {
  const result = estimate({
    ksloc: 100,
    scaleFactors: allScaleFactors('VL'),
    effortMultipliers: allEffortMultipliers('N'),
  });

  it('ΣSF de los 5 SF en Muy Bajo = 31.62', () => {
    expect(result.sumaSF).toBeCloseTo(31.62, 2);
  });

  it('E = 0.91 + 0.01 × 31.62 = 1.2262', () => {
    expect(result.E).toBeCloseTo(1.2262, 4);
  });

  it('EAF = 1 con los 17 EM en Nominal', () => {
    expect(result.EAF).toBeCloseTo(1, 10);
  });

  it('PM ≈ 832 personas-mes (valor exacto del modelo ≈ 833.2)', () => {
    expect(result.PM).toBeGreaterThanOrEqual(830);
    expect(result.PM).toBeLessThanOrEqual(835);
    expect(result.PM).toBeCloseTo(833.2, 0);
  });

  it('expone A y B y desglosa los 5 SF y los 17 EM para el panel paso a paso', () => {
    expect(result.A).toBe(2.94);
    expect(result.B).toBe(0.91);
    expect(result.scaleFactorLines).toHaveLength(5);
    expect(result.effortMultiplierLines).toHaveLength(17);
  });
});
