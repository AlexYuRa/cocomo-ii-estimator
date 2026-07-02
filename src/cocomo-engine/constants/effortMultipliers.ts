import type { EffortMultiplierKey, RatingTable } from '../types';

/**
 * Tabla oficial de los 17 Multiplicadores de Esfuerzo (COCOMO II.2000).
 * Su producto es el EAF. En "Nominal" cada uno vale 1.00 (EAF neutro = 1).
 *
 * IMPORTANTE: el rango de niveles NO es uniforme. Cada driver declara solo
 * los niveles que su tabla oficial admite (por eso `values` es parcial):
 *   - Rango completo (VL..XH): CPLX, SITE
 *   - Hasta XH pero sin VL:    RUSE
 *   - Solo N..XH:              TIME, STOR
 *   - Sin VL:                  DATA, PVOL
 *   - VL..VH (sin XH):         el resto
 */
export const EFFORT_MULTIPLIERS: ReadonlyArray<RatingTable<EffortMultiplierKey>> = [
  // --- Atributos del producto ---
  {
    key: 'RELY',
    label: 'Fiabilidad requerida del software',
    tooltip: 'Impacto de un fallo: desde leve molestia hasta riesgo de vidas humanas.',
    values: { VL: 0.82, L: 0.92, N: 1.0, H: 1.10, VH: 1.26 },
  },
  {
    key: 'DATA',
    label: 'Tamaño de la base de datos',
    tooltip: 'Relación entre el tamaño de los datos de prueba y el código (bytes/SLOC).',
    values: { L: 0.90, N: 1.0, H: 1.14, VH: 1.28 },
  },
  {
    key: 'CPLX',
    label: 'Complejidad del producto',
    tooltip: 'Complejidad de control, cálculo, E/S, gestión de datos e interfaces.',
    values: { VL: 0.73, L: 0.87, N: 1.0, H: 1.17, VH: 1.34, XH: 1.74 },
  },
  {
    key: 'RUSE',
    label: 'Desarrollo para reutilización',
    tooltip: 'Esfuerzo extra para construir componentes reutilizables.',
    values: { L: 0.95, N: 1.0, H: 1.07, VH: 1.15, XH: 1.24 },
  },
  {
    key: 'DOCU',
    label: 'Documentación según ciclo de vida',
    tooltip: 'Ajuste de la documentación a las necesidades del ciclo de vida.',
    values: { VL: 0.81, L: 0.91, N: 1.0, H: 1.11, VH: 1.23 },
  },

  // --- Atributos de la plataforma ---
  {
    key: 'TIME',
    label: 'Restricción de tiempo de ejecución',
    tooltip: 'Porcentaje del tiempo de CPU disponible que consume el sistema.',
    values: { N: 1.0, H: 1.11, VH: 1.29, XH: 1.63 },
  },
  {
    key: 'STOR',
    label: 'Restricción de almacenamiento principal',
    tooltip: 'Porcentaje de la memoria disponible que consume el sistema.',
    values: { N: 1.0, H: 1.05, VH: 1.17, XH: 1.46 },
  },
  {
    key: 'PVOL',
    label: 'Volatilidad de la plataforma',
    tooltip: 'Frecuencia de cambios del hardware/software base (SO, BD, etc.).',
    values: { L: 0.87, N: 1.0, H: 1.15, VH: 1.30 },
  },

  // --- Atributos del personal ---
  {
    key: 'ACAP',
    label: 'Capacidad del analista',
    tooltip: 'Habilidad de análisis y diseño del equipo (percentil).',
    values: { VL: 1.42, L: 1.19, N: 1.0, H: 0.85, VH: 0.71 },
  },
  {
    key: 'PCAP',
    label: 'Capacidad del programador',
    tooltip: 'Habilidad de programación del equipo como grupo (percentil).',
    values: { VL: 1.34, L: 1.15, N: 1.0, H: 0.88, VH: 0.76 },
  },
  {
    key: 'PCON',
    label: 'Continuidad del personal',
    tooltip: 'Rotación anual del personal del proyecto.',
    values: { VL: 1.29, L: 1.12, N: 1.0, H: 0.90, VH: 0.81 },
  },
  {
    key: 'APEX',
    label: 'Experiencia en la aplicación',
    tooltip: 'Experiencia del equipo en este tipo de aplicación.',
    values: { VL: 1.22, L: 1.10, N: 1.0, H: 0.88, VH: 0.81 },
  },
  {
    key: 'PLEX',
    label: 'Experiencia en la plataforma',
    tooltip: 'Experiencia con la plataforma de ejecución (SO, BD, red).',
    values: { VL: 1.19, L: 1.09, N: 1.0, H: 0.91, VH: 0.85 },
  },
  {
    key: 'LTEX',
    label: 'Experiencia en lenguaje y herramientas',
    tooltip: 'Experiencia con el lenguaje y las herramientas de desarrollo.',
    values: { VL: 1.20, L: 1.09, N: 1.0, H: 0.91, VH: 0.84 },
  },

  // --- Atributos del proyecto ---
  {
    key: 'TOOL',
    label: 'Uso de herramientas de software',
    tooltip: 'Madurez e integración de las herramientas de desarrollo.',
    values: { VL: 1.17, L: 1.09, N: 1.0, H: 0.90, VH: 0.78 },
  },
  {
    key: 'SITE',
    label: 'Desarrollo multi-sitio',
    tooltip: 'Dispersión geográfica del equipo y calidad de las comunicaciones.',
    values: { VL: 1.22, L: 1.09, N: 1.0, H: 0.93, VH: 0.86, XH: 0.80 },
  },
  {
    key: 'SCED',
    label: 'Cronograma de desarrollo requerido',
    tooltip: 'Compresión o expansión del cronograma respecto al nominal.',
    values: { VL: 1.43, L: 1.14, N: 1.0, H: 1.0, VH: 1.0 },
  },
];
