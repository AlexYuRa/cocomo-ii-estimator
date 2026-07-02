import { C, D, SCED_SCHEDULE_PERCENT } from './constants/schedule';
import type { EstimateBreakdown, Rating } from './types';

/** Desglose del cronograma y costo derivados de una estimación de esfuerzo. */
export interface ScheduleBreakdown {
  readonly C: number;
  readonly D: number;
  /** Exponente de cronograma: F = D + 0.2 × (E − B). */
  readonly F: number;
  /** Esfuerzo SIN el multiplicador SCED (PM_NS). */
  readonly pmExcludingSced: number;
  readonly scedRating: Rating;
  /** Porcentaje de compresión/expansión del cronograma (75…160). */
  readonly scedPercent: number;
  /** Tiempo de desarrollo en meses. */
  readonly TDEV: number;
  /** Personal promedio = PM / TDEV. */
  readonly avgStaff: number;
}

/** Exponente de cronograma F = D + 0.2 × (E − B). */
export function calcularF(E: number, B: number): number {
  return D + 0.2 * (E - B);
}

/** TDEV = C × (PM_NS)^F × (SCED% / 100). */
export function calcularTDEV(pmExcludingSced: number, F: number, scedPercent: number): number {
  return C * Math.pow(pmExcludingSced, F) * (scedPercent / 100);
}

/** Costo total estimado = PM × costo mensual por desarrollador. */
export function calcularCosto(PM: number, costoMensual: number): number {
  return PM * costoMensual;
}

/**
 * Orquestador del cronograma: deriva TDEV y personal promedio desde el desglose
 * de esfuerzo. Toma el nivel de SCED ya elegido (no requiere entrada nueva).
 */
export function estimateSchedule(breakdown: EstimateBreakdown): ScheduleBreakdown {
  const scedLine = breakdown.effortMultiplierLines.find((line) => line.key === 'SCED');
  const scedValue = scedLine?.value ?? 1;
  const scedRating = (scedLine?.rating ?? 'N') as Rating;
  const scedPercent = SCED_SCHEDULE_PERCENT[scedRating] ?? 100;

  const pmExcludingSced = breakdown.PM / scedValue;
  const F = calcularF(breakdown.E, breakdown.B);
  const TDEV = calcularTDEV(pmExcludingSced, F, scedPercent);
  const avgStaff = TDEV > 0 ? breakdown.PM / TDEV : 0;

  return { C, D, F, pmExcludingSced, scedRating, scedPercent, TDEV, avgStaff };
}
