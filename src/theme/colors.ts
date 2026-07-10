/**
 * Colores para SVG/canvas (Recharts y los puntos de leyenda), que NO pueden usar
 * clases de Tailwind. Fuente única: la leyenda y el gráfico de EM leen de aquí,
 * así no se desincronizan. Mantener en línea con los tokens de index.css.
 */

/** Acento de marca (terracota, = token --brand-600). Para las barras de SF. */
export const BRAND = 'oklch(0.552 0.134 48)';

/** Semántica de los Multiplicadores de Esfuerzo respecto al Nominal (1.0). */
export const EFFORT_COLORS = {
  increase: '#dc2626', // rojo: aumenta el esfuerzo (> 1)
  decrease: '#16a34a', // verde: reduce el esfuerzo (< 1)
  neutral: '#94a3b8', // slate: neutro (= 1)
} as const;

/**
 * Color propio de cada métrica principal, estable en toda la app.
 * Espejo (para SVG/canvas) de los tonos de MetricCard: esfuerzo usa la marca;
 * duración/equipo/costo usan teal-600, violet-600 y blue-600 de Tailwind.
 */
export const METRIC_COLORS = {
  effort: BRAND,
  duration: '#0d9488',
  team: '#7c3aed',
  cost: '#2563eb',
} as const;
