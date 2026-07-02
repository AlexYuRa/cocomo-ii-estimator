import { RATING_ORDER } from './types';
import type { Rating, RatingTable } from './types';

/** ¿Este driver admite el nivel `rating`? (clave para los selects dinámicos). */
export function isAllowedRating<K extends string>(
  table: RatingTable<K>,
  rating: Rating,
): boolean {
  return Object.prototype.hasOwnProperty.call(table.values, rating);
}

/**
 * Niveles válidos de un driver, en orden canónico (VL→XH).
 * La UI usa esto para generar las opciones de cada <select>.
 */
export function allowedRatings<K extends string>(table: RatingTable<K>): Rating[] {
  return RATING_ORDER.filter((rating) => isAllowedRating(table, rating));
}

/**
 * Devuelve el valor numérico de tabla para un nivel dado.
 * Lanza error si el nivel no existe para ese driver (defensa del dominio):
 * imposible producir un cálculo con un nivel inexistente.
 */
export function resolveValue<K extends string>(
  table: RatingTable<K>,
  rating: Rating,
): number {
  const value = table.values[rating];
  if (value === undefined) {
    throw new Error(
      `Nivel "${rating}" no válido para "${table.key}". ` +
        `Niveles permitidos: ${allowedRatings(table).join(', ')}.`,
    );
  }
  return value;
}

/** KSLOC válido: número finito y estrictamente positivo. */
export function isValidKsloc(ksloc: number): boolean {
  return Number.isFinite(ksloc) && ksloc > 0;
}
