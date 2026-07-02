import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ScheduleCostPanel } from '../ScheduleCostPanel';
import { estimate } from '../../../cocomo-engine';
import { EFFORT_MULTIPLIERS } from '../../../cocomo-engine/constants/effortMultipliers';
import { SCALE_FACTORS } from '../../../cocomo-engine/constants/scaleFactors';
import type {
  EffortMultiplierSelections,
  Rating,
  ScaleFactorSelections,
} from '../../../cocomo-engine';

const breakdown = estimate({
  ksloc: 100,
  scaleFactors: Object.fromEntries(
    SCALE_FACTORS.map((sf) => [sf.key, 'VL' as Rating]),
  ) as ScaleFactorSelections,
  effortMultipliers: Object.fromEntries(
    EFFORT_MULTIPLIERS.map((em) => [em.key, 'N' as Rating]),
  ) as EffortMultiplierSelections,
});

describe('ScheduleCostPanel (render)', () => {
  it('renderiza TDEV y las fórmulas KaTeX sin lanzar', () => {
    const html = renderToStaticMarkup(<ScheduleCostPanel breakdown={breakdown} />);
    expect(html).toContain('katex'); // las fórmulas se renderizan con KaTeX
    expect(html).toContain('Tiempo ('); // la etiqueta TDEV va dentro de KaTeX
    expect(html).toContain('TDEV'); // presente en el MathML de KaTeX
    expect(html).toContain('Costo estimado');
  });
});
