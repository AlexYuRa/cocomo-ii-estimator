import { A, B } from './constants/modelConstants';
import { EFFORT_MULTIPLIERS } from './constants/effortMultipliers';
import { SCALE_FACTORS } from './constants/scaleFactors';
import { calcularE, calcularEAF, calcularPM, calcularSumaSF } from './formulas';
import { isValidKsloc, resolveValue } from './validators';
import { RATING_LABELS } from './types';
import type {
  EffortMultiplierKey,
  EstimateBreakdown,
  EstimateInput,
  FactorLine,
  RatingTable,
  ScaleFactorKey,
} from './types';

/**
 * Orquestador del motor: resuelve cada nivel cualitativo contra su tabla,
 * aplica las fórmulas y devuelve un desglose estructurado.
 *
 * Recorre las tablas CANÓNICAS (no las claves de entrada) para garantizar
 * orden estable y que estén los 5 SF y los 17 EM completos.
 */
export function estimate(input: EstimateInput): EstimateBreakdown {
  if (!isValidKsloc(input.ksloc)) {
    throw new Error('KSLOC debe ser un número positivo.');
  }

  const scaleFactorLines = toLines(SCALE_FACTORS, (table) => input.scaleFactors[table.key]);
  const sumaSF = calcularSumaSF(scaleFactorLines.map((line) => line.value));
  const E = calcularE(sumaSF);

  const effortMultiplierLines = toLines(
    EFFORT_MULTIPLIERS,
    (table) => input.effortMultipliers[table.key],
  );
  const EAF = calcularEAF(effortMultiplierLines.map((line) => line.value));

  const PM = calcularPM(input.ksloc, E, EAF);

  return {
    ksloc: input.ksloc,
    A,
    B,
    scaleFactorLines,
    sumaSF,
    E,
    effortMultiplierLines,
    EAF,
    PM,
  };
}

/** Helper genérico: convierte cada tabla + nivel elegido en una línea resuelta. */
function toLines<K extends string>(
  tables: ReadonlyArray<RatingTable<K>>,
  pickRating: (table: RatingTable<K>) => Parameters<typeof resolveValue>[1],
): FactorLine<K>[] {
  return tables.map((table) => {
    const rating = pickRating(table);
    return {
      key: table.key,
      label: table.label,
      rating,
      ratingLabel: RATING_LABELS[rating],
      value: resolveValue(table, rating),
    };
  });
}

// Re-export de tipos de clave por conveniencia de los consumidores.
export type { ScaleFactorKey, EffortMultiplierKey };
