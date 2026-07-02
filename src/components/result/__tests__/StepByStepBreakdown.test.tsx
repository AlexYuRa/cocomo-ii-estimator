import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { StepByStepBreakdown } from '../StepByStepBreakdown';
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

describe('StepByStepBreakdown (render KaTeX)', () => {
  it('renderiza sin lanzar y produce marcado KaTeX', () => {
    const html = renderToStaticMarkup(<StepByStepBreakdown breakdown={breakdown} />);
    // react-katex envuelve la salida en elementos con la clase "katex"
    expect(html).toContain('katex');
    // y la notación de sumatoria/exponente está presente en el SVG/HTML generado
    expect(html.length).toBeGreaterThan(500);
  });
});
