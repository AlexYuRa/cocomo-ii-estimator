/**
 * Tipos del dominio COCOMO II Post-Architecture.
 * Este archivo NO importa nada externo: es el contrato puro del motor.
 */

/** Los 6 niveles cualitativos posibles del modelo. */
export type Rating = 'VL' | 'L' | 'N' | 'H' | 'VH' | 'XH';

/** Etiquetas legibles para la UI y el panel paso a paso. */
export const RATING_LABELS: Readonly<Record<Rating, string>> = {
  VL: 'Muy Bajo',
  L: 'Bajo',
  N: 'Nominal',
  H: 'Alto',
  VH: 'Muy Alto',
  XH: 'Extra Alto',
};

/** Orden canónico de los niveles (de menor a mayor). */
export const RATING_ORDER: ReadonlyArray<Rating> = ['VL', 'L', 'N', 'H', 'VH', 'XH'];

/** Los 5 Factores de Escala (intervienen en el exponente E). */
export type ScaleFactorKey = 'PREC' | 'FLEX' | 'RESL' | 'TEAM' | 'PMAT';

/** Los 17 Multiplicadores de Esfuerzo (intervienen en el EAF). */
export type EffortMultiplierKey =
  | 'RELY' | 'DATA' | 'CPLX' | 'RUSE' | 'DOCU'
  | 'TIME' | 'STOR' | 'PVOL'
  | 'ACAP' | 'PCAP' | 'PCON' | 'APEX' | 'PLEX' | 'LTEX'
  | 'TOOL' | 'SITE' | 'SCED';

/**
 * Tabla oficial de un driver (SF o EM).
 *
 * `values` es PARCIAL a propósito: cada driver declara únicamente los niveles
 * que su tabla oficial admite. Así, TIME no tiene 'VL'/'L', y la UI genera sus
 * opciones leyendo las claves de `values` — nunca asume los 6 niveles.
 */
export interface RatingTable<K extends string> {
  readonly key: K;
  readonly label: string;
  readonly tooltip: string;
  readonly values: Partial<Readonly<Record<Rating, number>>>;
}

/** Selección del usuario: a cada driver se le asigna un nivel cualitativo. */
export type ScaleFactorSelections = Record<ScaleFactorKey, Rating>;
export type EffortMultiplierSelections = Record<EffortMultiplierKey, Rating>;

/** Entrada completa para una estimación. */
export interface EstimateInput {
  readonly ksloc: number;
  readonly scaleFactors: ScaleFactorSelections;
  readonly effortMultipliers: EffortMultiplierSelections;
}

/** Una línea ya resuelta (driver + nivel elegido + valor numérico de tabla). */
export interface FactorLine<K extends string> {
  readonly key: K;
  readonly label: string;
  readonly rating: Rating;
  readonly ratingLabel: string;
  readonly value: number;
}

/**
 * Resultado estructurado y listo para renderizar el panel paso a paso.
 * La UI solo PINTA este objeto; no recalcula nada.
 */
export interface EstimateBreakdown {
  readonly ksloc: number;
  readonly A: number;
  readonly B: number;
  readonly scaleFactorLines: ReadonlyArray<FactorLine<ScaleFactorKey>>;
  readonly sumaSF: number;
  readonly E: number;
  readonly effortMultiplierLines: ReadonlyArray<FactorLine<EffortMultiplierKey>>;
  readonly EAF: number;
  readonly PM: number;
}
