import { A, B, SF_COEFFICIENT } from './constants/modelConstants';

/**
 * Fórmulas del modelo COCOMO II Post-Architecture.
 * Funciones puras y pequeñas: operan sobre números, no sobre tablas ni UI.
 * Las tablas se resuelven en `estimate.ts`; aquí solo hay matemática.
 */

/** ΣSF = suma de los valores numéricos de los 5 Factores de Escala. */
export function calcularSumaSF(scaleFactorValues: ReadonlyArray<number>): number {
  return scaleFactorValues.reduce((acc, v) => acc + v, 0);
}

/** Exponente de escala: E = B + 0.01 × ΣSF. */
export function calcularE(sumaSF: number): number {
  return B + SF_COEFFICIENT * sumaSF;
}

/** EAF = producto de los valores numéricos de los 17 Multiplicadores de Esfuerzo. */
export function calcularEAF(effortMultiplierValues: ReadonlyArray<number>): number {
  return effortMultiplierValues.reduce((acc, v) => acc * v, 1);
}

/** Esfuerzo nominal en personas-mes: PM = A × KSLOC^E × EAF. */
export function calcularPM(ksloc: number, e: number, eaf: number): number {
  return A * Math.pow(ksloc, e) * eaf;
}
