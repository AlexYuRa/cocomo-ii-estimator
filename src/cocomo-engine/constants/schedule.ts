import type { Rating } from '../types';

/**
 * Constantes de la ecuación de cronograma (TDEV) — COCOMO II.2000.
 * No varían por proyecto.
 */
export const C = 3.67;
export const D = 0.28;

/**
 * Porcentaje de compresión/expansión de cronograma asociado al nivel de SCED.
 * OJO: esto NO es el valor EM de SCED (1.43, 1.14, …), sino el SCED% que entra
 * en la ecuación de TDEV. SCED no admite Extra Alto.
 */
export const SCED_SCHEDULE_PERCENT: Partial<Readonly<Record<Rating, number>>> = {
  VL: 75,
  L: 85,
  N: 100,
  H: 130,
  VH: 160,
};
