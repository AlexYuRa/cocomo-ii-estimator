import { describe, expect, it } from 'vitest';
import { eLatex, eafLatex, fLatex, pmLatex, sumaSFLatex, tdevLatex } from '../latexFormulas';
import { estimate, estimateSchedule } from '../../cocomo-engine';
import { EFFORT_MULTIPLIERS } from '../../cocomo-engine/constants/effortMultipliers';
import { SCALE_FACTORS } from '../../cocomo-engine/constants/scaleFactors';
import type {
  EffortMultiplierSelections,
  Rating,
  ScaleFactorSelections,
} from '../../cocomo-engine';

const b = estimate({
  ksloc: 100,
  scaleFactors: Object.fromEntries(
    SCALE_FACTORS.map((sf) => [sf.key, 'VL' as Rating]),
  ) as ScaleFactorSelections,
  effortMultipliers: Object.fromEntries(
    EFFORT_MULTIPLIERS.map((em) => [em.key, 'N' as Rating]),
  ) as EffortMultiplierSelections,
});

describe('latexFormulas (caso de validación)', () => {
  it('ΣSF sustituye los 5 valores y la suma', () => {
    expect(sumaSFLatex(b)).toBe(
      '\\Sigma SF = 6.20 + 5.07 + 7.07 + 5.48 + 7.80 = 31.62',
    );
  });

  it('E sustituye B, ΣSF y el resultado', () => {
    expect(eLatex(b)).toBe('E = 0.91 + 0.01 \\times 31.62 = 1.2262');
  });

  it('EAF usa \\times y termina en el producto', () => {
    expect(eafLatex(b)).toContain('\\times');
    expect(eafLatex(b)).toMatch(/= 1\.0000$/);
  });

  it('PM usa exponente con llaves y los números del usuario', () => {
    expect(pmLatex(b)).toBe('PM = 2.94 \\times 100^{1.2262} \\times 1.0000 = 833.20');
  });

  it('F sustituye D, E y B', () => {
    const s = estimateSchedule(b);
    expect(fLatex(b, s)).toBe('F = 0.28 + 0.2 \\times (1.2262 - 0.91) = 0.3432');
  });

  it('TDEV sustituye C, PM_NS, F y SCED%', () => {
    const s = estimateSchedule(b);
    expect(tdevLatex(s)).toMatch(/^TDEV = 3\.67 \\times 833\.20\^\{0\.3432\} \\times \\dfrac\{100\}\{100\} = 36\.9/);
  });
});
