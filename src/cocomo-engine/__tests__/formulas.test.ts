import { describe, expect, it } from 'vitest';
import { calcularE, calcularEAF, calcularPM, calcularSumaSF } from '../formulas';
import { allowedRatings, resolveValue } from '../validators';
import { EFFORT_MULTIPLIERS } from '../constants/effortMultipliers';
import { SCALE_FACTORS } from '../constants/scaleFactors';

describe('fórmulas puras', () => {
  it('calcularSumaSF suma los valores', () => {
    expect(calcularSumaSF([6.2, 5.07, 7.07, 5.48, 7.8])).toBeCloseTo(31.62, 5);
    expect(calcularSumaSF([])).toBe(0);
  });

  it('calcularE aplica E = B + 0.01 × ΣSF', () => {
    expect(calcularE(31.62)).toBeCloseTo(1.2262, 5);
    expect(calcularE(0)).toBeCloseTo(0.91, 5); // B puro
  });

  it('calcularEAF multiplica los valores (1 es el neutro)', () => {
    expect(calcularEAF([])).toBe(1);
    expect(calcularEAF([1, 1, 1])).toBe(1);
    expect(calcularEAF([1.1, 0.9])).toBeCloseTo(0.99, 5);
  });

  it('calcularPM aplica PM = A × KSLOC^E × EAF', () => {
    // A=2.94, con E=1 y EAF=1 → PM = 2.94 × KSLOC
    expect(calcularPM(100, 1, 1)).toBeCloseTo(294, 5);
  });
});

describe('tablas oficiales (rangos por driver)', () => {
  it('solo CPLX y SITE tienen los 6 niveles', () => {
    const conSeisNiveles = EFFORT_MULTIPLIERS.filter((t) => allowedRatings(t).length === 6).map(
      (t) => t.key,
    );
    expect(conSeisNiveles.sort()).toEqual(['CPLX', 'SITE']);
  });

  it('TIME y STOR solo admiten N, H, VH, XH', () => {
    const time = EFFORT_MULTIPLIERS.find((t) => t.key === 'TIME')!;
    const stor = EFFORT_MULTIPLIERS.find((t) => t.key === 'STOR')!;
    expect(allowedRatings(time)).toEqual(['N', 'H', 'VH', 'XH']);
    expect(allowedRatings(stor)).toEqual(['N', 'H', 'VH', 'XH']);
  });

  it('DATA, RUSE y PVOL no admiten VL', () => {
    for (const key of ['DATA', 'RUSE', 'PVOL'] as const) {
      const table = EFFORT_MULTIPLIERS.find((t) => t.key === key)!;
      expect(allowedRatings(table)).not.toContain('VL');
    }
  });

  it('los 5 Factores de Escala admiten los 6 niveles', () => {
    for (const sf of SCALE_FACTORS) {
      expect(allowedRatings(sf)).toEqual(['VL', 'L', 'N', 'H', 'VH', 'XH']);
    }
  });

  it('todos los EM valen 1.00 en Nominal (EAF neutro)', () => {
    for (const em of EFFORT_MULTIPLIERS) {
      expect(resolveValue(em, 'N')).toBe(1.0);
    }
  });

  it('resolveValue lanza error ante un nivel inexistente (TIME en VL)', () => {
    const time = EFFORT_MULTIPLIERS.find((t) => t.key === 'TIME')!;
    expect(() => resolveValue(time, 'VL')).toThrow(/no válido para "TIME"/);
  });
});
