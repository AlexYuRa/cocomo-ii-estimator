import type { EstimateBreakdown, ScheduleBreakdown } from '../cocomo-engine';

/**
 * Construcción pura de cadenas LaTeX para el panel paso a paso.
 * Separar esto del componente lo hace testeable y mantiene la UI declarativa.
 *
 * `GENERAL_FORMULAS` son las fórmulas genéricas (se renderizan con <BlockMath>).
 * Las funciones `*Latex` producen la versión con los números del usuario
 * sustituidos (se renderizan con <InlineMath>).
 */
export const GENERAL_FORMULAS = {
  sumaSF: '\\Sigma SF = \\sum_{j=1}^{5} SF_j',
  E: 'E = B + 0.01 \\times \\Sigma SF',
  EAF: 'EAF = \\prod_{i=1}^{17} EM_i',
  PM: 'PM = A \\times Size^{E} \\times EAF',
  F: 'F = D + 0.2 \\times (E - B)',
  TDEV: 'TDEV = C \\times (PM_{NS})^{F} \\times \\dfrac{SCED\\%}{100}',
} as const;

/** ΣSF = 6.20 + 5.07 + ... = 31.62 */
export function sumaSFLatex(b: EstimateBreakdown): string {
  const terms = b.scaleFactorLines.map((l) => l.value.toFixed(2)).join(' + ');
  return `\\Sigma SF = ${terms} = ${b.sumaSF.toFixed(2)}`;
}

/** E = 0.91 + 0.01 × 31.62 = 1.2262 */
export function eLatex(b: EstimateBreakdown): string {
  return `E = ${b.B} + 0.01 \\times ${b.sumaSF.toFixed(2)} = ${b.E.toFixed(4)}`;
}

/** EAF = 1.00 × 1.00 × ... = 1.0000 */
export function eafLatex(b: EstimateBreakdown): string {
  const terms = b.effortMultiplierLines.map((l) => l.value.toFixed(2)).join(' \\times ');
  return `EAF = ${terms} = ${b.EAF.toFixed(4)}`;
}

/** PM = 2.94 × 100^{1.2262} × 1.0000 = 833.20 */
export function pmLatex(b: EstimateBreakdown): string {
  return (
    `PM = ${b.A} \\times ${b.ksloc}^{${b.E.toFixed(4)}} ` +
    `\\times ${b.EAF.toFixed(4)} = ${b.PM.toFixed(2)}`
  );
}

/** F = 0.28 + 0.2 × (1.2262 − 0.91) = 0.3432 */
export function fLatex(b: EstimateBreakdown, s: ScheduleBreakdown): string {
  return `F = ${s.D} + 0.2 \\times (${b.E.toFixed(4)} - ${b.B}) = ${s.F.toFixed(4)}`;
}

/** TDEV = 3.67 × 833.20^{0.3432} × (100/100) = 36.91 */
export function tdevLatex(s: ScheduleBreakdown): string {
  return (
    `TDEV = ${s.C} \\times ${s.pmExcludingSced.toFixed(2)}^{${s.F.toFixed(4)}} ` +
    `\\times \\dfrac{${s.scedPercent}}{100} = ${s.TDEV.toFixed(2)}`
  );
}
