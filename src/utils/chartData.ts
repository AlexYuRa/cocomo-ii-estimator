import type { EstimateBreakdown } from '../cocomo-engine';

/** Efecto de un Multiplicador de Esfuerzo respecto al Nominal (1.00). */
export type EmEffect = 'increase' | 'decrease' | 'neutral';

export interface ScaleFactorDatum {
  key: string;
  label: string;
  rating: string;
  value: number;
  /** Participación porcentual en ΣSF (para la "distribución"). */
  share: number;
}

export interface EffortMultiplierDatum {
  key: string;
  label: string;
  rating: string;
  value: number;
  effect: EmEffect;
}

/** Clasifica un EM: > 1 aumenta el esfuerzo, < 1 lo reduce, = 1 es neutro. */
export function emEffect(value: number): EmEffect {
  if (value > 1) return 'increase';
  if (value < 1) return 'decrease';
  return 'neutral';
}

/** Datos para el gráfico de distribución de los 5 Factores de Escala. */
export function scaleFactorChartData(b: EstimateBreakdown): ScaleFactorDatum[] {
  return b.scaleFactorLines.map((line) => ({
    key: line.key,
    label: line.label,
    rating: `${line.ratingLabel} (${line.rating})`,
    value: line.value,
    share: b.sumaSF > 0 ? (line.value / b.sumaSF) * 100 : 0,
  }));
}

/** Datos para el gráfico de comparación de los 17 Multiplicadores de Esfuerzo. */
export function effortMultiplierChartData(b: EstimateBreakdown): EffortMultiplierDatum[] {
  return b.effortMultiplierLines.map((line) => ({
    key: line.key,
    label: line.label,
    rating: `${line.ratingLabel} (${line.rating})`,
    value: line.value,
    effect: emEffect(line.value),
  }));
}

/**
 * Los 17 EM ordenados de mayor a menor impacto (valor descendente): arriba los
 * que más aumentan el esfuerzo, abajo los que más lo reducen.
 */
export function effortMultipliersByImpact(b: EstimateBreakdown): EffortMultiplierDatum[] {
  return [...effortMultiplierChartData(b)].sort((a, c) => c.value - a.value);
}
