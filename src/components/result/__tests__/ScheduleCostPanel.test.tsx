import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ScheduleCostPanel } from '../ScheduleCostPanel';
import { calcularCosto, estimate, estimateSchedule } from '../../../cocomo-engine';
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

const schedule = estimateSchedule(breakdown);

const noop = () => {};

describe('ScheduleCostPanel (render)', () => {
  it('renderiza las fórmulas KaTeX del cronograma sin lanzar', () => {
    const html = renderToStaticMarkup(
      <ScheduleCostPanel
        breakdown={breakdown}
        schedule={schedule}
        moneda="S/"
        onMonedaChange={noop}
        costoMensual=""
        onCostoMensualChange={noop}
        costoTotal={null}
      />,
    );
    expect(html).toContain('katex'); // las fórmulas se renderizan con KaTeX
    expect(html).toContain('TDEV'); // presente en el MathML de KaTeX
    expect(html).toContain('Costo estimado');
    expect(html).toContain('Ingresa un costo mensual positivo');
  });

  it('muestra el costo total cuando el padre lo calcula', () => {
    const costoTotal = calcularCosto(breakdown.PM, 5000);
    const html = renderToStaticMarkup(
      <ScheduleCostPanel
        breakdown={breakdown}
        schedule={schedule}
        moneda="S/"
        onMonedaChange={noop}
        costoMensual="5000"
        onCostoMensualChange={noop}
        costoTotal={costoTotal}
      />,
    );
    expect(html).toContain('Costo total estimado');
  });
});
