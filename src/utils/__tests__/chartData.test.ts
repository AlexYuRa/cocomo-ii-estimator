import { describe, expect, it } from 'vitest';
import {
  effortCurveData,
  effortMultiplierChartData,
  effortMultipliersByImpact,
  emEffect,
  historyComparisonData,
  scaleFactorChartData,
} from '../chartData';
import { buildRecord } from '../../services/historyStorage';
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

describe('effortCurveData', () => {
  it('incluye el punto exacto del proyecto y es monótona creciente', () => {
    const b = estimate({ ksloc: 100, scaleFactors: sf('VL'), effortMultipliers: em({}) });
    const data = effortCurveData(b);
    const current = data.find((p) => p.ksloc === b.ksloc);
    expect(current).toBeDefined();
    expect(current!.pm).toBeCloseTo(b.PM, 10); // mismo PM que el desglose
    for (let i = 1; i < data.length; i++) {
      expect(data[i].pm).toBeGreaterThan(data[i - 1].pm); // PM crece con el tamaño
    }
    // el rango llega hasta ~2× el tamaño del proyecto
    expect(data[data.length - 1].ksloc).toBeCloseTo(b.ksloc * 2, 8);
  });

  it('con E > 1 duplicar el tamaño más que duplica el esfuerzo (deseconomía)', () => {
    const b = estimate({ ksloc: 100, scaleFactors: sf('VL'), effortMultipliers: em({}) });
    expect(b.E).toBeGreaterThan(1);
    const data = effortCurveData(b);
    const atSize = data.find((p) => p.ksloc === b.ksloc)!;
    const atDouble = data[data.length - 1];
    expect(atDouble.pm).toBeGreaterThan(2 * atSize.pm);
  });
});

describe('historyComparisonData', () => {
  const breakdownDe = (ksloc: number) =>
    estimate({ ksloc, scaleFactors: sf('N'), effortMultipliers: em({}) });

  it('reconstruye PM y TDEV por registro y devuelve orden cronológico', () => {
    // El historial guarda el más reciente primero.
    const records = [
      buildRecord(breakdownDe(200), { id: 'b', createdAt: '2026-07-02T10:00:00Z' }),
      buildRecord(breakdownDe(100), { id: 'a', createdAt: '2026-07-01T10:00:00Z' }),
    ];
    const data = historyComparisonData(records);
    expect(data.map((d) => d.id)).toEqual(['a', 'b']); // cronológico
    expect(data[0].PM).toBeCloseTo(breakdownDe(100).PM, 1);
    expect(data[1].PM).toBeGreaterThan(data[0].PM);
    expect(data.every((d) => d.TDEV > 0)).toBe(true);
    expect(data[0].name).toContain('100 KSLOC');
  });

  it('limita a las últimas `limit` estimaciones', () => {
    const records = Array.from({ length: 12 }, (_, i) =>
      buildRecord(breakdownDe(10 + i), { id: `r${i}`, createdAt: '2026-07-01T10:00:00Z' }),
    );
    expect(historyComparisonData(records, 8)).toHaveLength(8);
  });
});
