import { z } from 'zod';
import {
  EFFORT_MULTIPLIERS,
  SCALE_FACTORS,
  type EffortMultiplierKey,
  type Rating,
  type ScaleFactorKey,
} from '../cocomo-engine';

/** Enum de niveles cualitativos para los selects. */
const ratingSchema = z.enum(['VL', 'L', 'N', 'H', 'VH', 'XH']);

/** Construye un objeto Zod con una clave `ratingSchema` por cada driver. */
function ratingsObject<K extends string>(keys: ReadonlyArray<K>) {
  const shape = Object.fromEntries(keys.map((k) => [k, ratingSchema])) as Record<
    K,
    typeof ratingSchema
  >;
  return z.object(shape);
}

const scaleFactorKeys = SCALE_FACTORS.map((sf) => sf.key);
const effortMultiplierKeys = EFFORT_MULTIPLIERS.map((em) => em.key);

/**
 * Esquema del formulario.
 * `ksloc` se recibe como texto del input y se coacciona a número:
 * debe ser finito y estrictamente positivo (ni vacío ni negativo).
 */
export const estimatorSchema = z.object({
  projectName: z
    .string()
    .trim()
    .max(80, 'El nombre no puede exceder 80 caracteres.')
    .default(''),
  ksloc: z
    .union([z.string(), z.number()])
    .transform((v) => (typeof v === 'string' ? v.trim() : v))
    .refine((v) => v !== '' && v !== null && v !== undefined, {
      message: 'Ingresa el tamaño en KSLOC.',
    })
    .pipe(
      z.coerce
        .number({ invalid_type_error: 'KSLOC debe ser un número.' })
        .finite('KSLOC debe ser un número válido.')
        .positive('KSLOC debe ser mayor que 0.'),
    ),
  scaleFactors: ratingsObject(scaleFactorKeys),
  effortMultipliers: ratingsObject(effortMultiplierKeys),
});

/**
 * Dos tipos derivados del MISMO esquema (fuente única de verdad):
 * - Input: lo que vive en el formulario (ksloc aún como texto del <input>).
 * - Values: lo que entrega handleSubmit tras validar/coaccionar (ksloc: number).
 * Así el useForm tipa el estado crudo sin casts.
 */
export type EstimatorFormInput = z.input<typeof estimatorSchema>;
export type EstimatorFormValues = z.output<typeof estimatorSchema>;

/** Valores iniciales: KSLOC vacío y todos los drivers en Nominal (EAF = 1). */
export const defaultFormValues: EstimatorFormInput = {
  projectName: '',
  ksloc: '',
  scaleFactors: Object.fromEntries(
    scaleFactorKeys.map((k) => [k, 'N']),
  ) as Record<ScaleFactorKey, Rating>,
  effortMultipliers: Object.fromEntries(
    effortMultiplierKeys.map((k) => [k, 'N']),
  ) as Record<EffortMultiplierKey, Rating>,
};
