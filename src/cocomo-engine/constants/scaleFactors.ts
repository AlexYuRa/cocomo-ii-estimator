import type { RatingTable, ScaleFactorKey } from '../types';

/**
 * Tabla oficial de los 5 Factores de Escala (COCOMO II.2000).
 * Los 5 admiten los 6 niveles (VL..XH). Suman ΣSF y alimentan el exponente E.
 *
 * Verificación: los 5 en "Muy Bajo" (VL) suman 31.62.
 */
export const SCALE_FACTORS: ReadonlyArray<RatingTable<ScaleFactorKey>> = [
  {
    key: 'PREC',
    label: 'Precedentes (experiencia previa)',
    tooltip: 'Qué tan similar es el proyecto a otros que el equipo ya desarrolló.',
    values: { VL: 6.20, L: 4.96, N: 3.72, H: 2.48, VH: 1.24, XH: 0.0 },
  },
  {
    key: 'FLEX',
    label: 'Flexibilidad de desarrollo',
    tooltip: 'Grado de holgura frente a requisitos y restricciones impuestas.',
    values: { VL: 5.07, L: 4.05, N: 3.04, H: 2.03, VH: 1.01, XH: 0.0 },
  },
  {
    key: 'RESL',
    label: 'Resolución de arquitectura y riesgos',
    tooltip: 'Cuánto se han resuelto la arquitectura y los riesgos al inicio.',
    values: { VL: 7.07, L: 5.65, N: 4.24, H: 2.83, VH: 1.41, XH: 0.0 },
  },
  {
    key: 'TEAM',
    label: 'Cohesión del equipo',
    tooltip: 'Sintonía entre stakeholders y capacidad de trabajar juntos.',
    values: { VL: 5.48, L: 4.38, N: 3.29, H: 2.19, VH: 1.10, XH: 0.0 },
  },
  {
    key: 'PMAT',
    label: 'Madurez del proceso',
    tooltip: 'Nivel de madurez del proceso (escala derivada de CMM/CMMI).',
    values: { VL: 7.80, L: 6.24, N: 4.68, H: 3.12, VH: 1.56, XH: 0.0 },
  },
];
