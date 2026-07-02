/**
 * Constantes de calibración COCOMO II.2000 — Post-Architecture.
 * Boehm et al., "COCOMO II Model Definition Manual".
 *
 * NO varían según el proyecto. Son el único lugar donde viven A y B.
 */
export const A = 2.94;
export const B = 0.91;

/** Coeficiente que escala ΣSF dentro del exponente: E = B + SF_COEFFICIENT × ΣSF. */
export const SF_COEFFICIENT = 0.01;
