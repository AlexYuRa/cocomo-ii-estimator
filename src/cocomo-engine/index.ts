/**
 * API pública del motor COCOMO II.
 * La UI (y cualquier futuro CLI o backend) importa SOLO desde aquí.
 */
export { estimate } from './estimate';
export {
  calcularSumaSF,
  calcularE,
  calcularEAF,
  calcularPM,
} from './formulas';
export {
  calcularF,
  calcularTDEV,
  calcularCosto,
  estimateSchedule,
  type ScheduleBreakdown,
} from './schedule';
export { C, D, SCED_SCHEDULE_PERCENT } from './constants/schedule';
export {
  allowedRatings,
  isAllowedRating,
  isValidKsloc,
  resolveValue,
} from './validators';
export { SCALE_FACTORS } from './constants/scaleFactors';
export { EFFORT_MULTIPLIERS } from './constants/effortMultipliers';
export { A, B, SF_COEFFICIENT } from './constants/modelConstants';
export { RATING_LABELS, RATING_ORDER } from './types';
export type {
  Rating,
  ScaleFactorKey,
  EffortMultiplierKey,
  RatingTable,
  ScaleFactorSelections,
  EffortMultiplierSelections,
  EstimateInput,
  EstimateBreakdown,
  FactorLine,
} from './types';
