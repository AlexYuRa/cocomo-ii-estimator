import { describe, expect, it } from 'vitest';
import {
  effortMultiplierChartData,
  effortMultipliersByImpact,
  emEffect,
  scaleFactorChartData,
} from '../chartData';
import { estimate } from '../../cocomo-engine';
import { EFFORT_MULTIPLIERS } from '../../cocomo-engine/constants/effortMultipliers';
import { SCALE_FACTORS } from '../../cocomo-engine/constants/scaleFactors';
import type {
  EffortMultiplierSelections,
  Rating,
  ScaleFactorSelections,
} from '../../cocomo-engine';

function sf(r: Rating): ScaleFactorSelections {
  return Object.fromEntries(SCALE_FACTORS.map((s) => [s.key, r])) as ScaleFactorSelections;
}
function em(map: Partial<Record<string, Rating>>, base: Rating = 'N'): EffortMultiplierSelections {
  return Object.fromEntries(
    EFFORT_MULTIPLIERS.map((e) => [e.key, map[e.key] ?? base]),
  ) as EffortMultiplierSelections;
}

describe('emEffect', () => {
  it('clasifica respecto al nominal 1.00', () => {
    expect(emEffect(1.34)).toBe('increase');
    expect(emEffect(0.85)).toBe('decrease');
    expect(emEffect(1)).toBe('neutral');
  });
});

describe('scaleFactorChartData', () => {
  it('produce 5 puntos cuya participación suma 100%', () => {
    const b = estimate({ ksloc: 100, scaleFactors: sf('VL'), effortMultipliers: em({}) });
    const data = scaleFactorChartData(b);
    expect(data).toHaveLength(5);
    const totalShare = data.reduce((acc, d) => acc + d.share, 0);
    expect(totalShare).toBeCloseTo(100, 5);
  });

  it('share = 0 cuando ΣSF = 0 (todos en Extra Alto) sin dividir por cero', () => {
    const b = estimate({ ksloc: 100, scaleFactors: sf('XH'), effortMultipliers: em({}) });
    const data = scaleFactorChartData(b);
    expect(data.every((d) => d.share === 0)).toBe(true);
  });
});

describe('effortMultiplierChartData', () => {
  it('marca correctamente increase/decrease/neutral', () => {
    const b = estimate({
      ksloc: 100,
      scaleFactors: sf('N'),
      effortMultipliers: em({ CPLX: 'XH', ACAP: 'VH' }), // CPLX=1.74 (sube), ACAP=0.71 (baja)
    });
    const data = effortMultiplierChartData(b);
    expect(data.find((d) => d.key === 'CPLX')?.effect).toBe('increase');
    expect(data.find((d) => d.key === 'ACAP')?.effect).toBe('decrease');
    expect(data.find((d) => d.key === 'RELY')?.effect).toBe('neutral'); // nominal
    expect(data).toHaveLength(17);
  });

  it('effortMultipliersByImpact ordena de mayor a menor valor', () => {
    const b = estimate({
      ksloc: 100,
      scaleFactors: sf('N'),
      effortMultipliers: em({ CPLX: 'XH', ACAP: 'VH' }),
    });
    const data = effortMultipliersByImpact(b);
    expect(data).toHaveLength(17);
    // CPLX=1.74 debe quedar primero; ACAP=0.71 último
    expect(data[0].key).toBe('CPLX');
    expect(data[data.length - 1].key).toBe('ACAP');
    // estrictamente no creciente
    for (let i = 1; i < data.length; i++) {
      expect(data[i - 1].value).toBeGreaterThanOrEqual(data[i].value);
    }
  });
});
