import { useFormContext, type Path } from 'react-hook-form';
import {
  RATING_LABELS,
  allowedRatings,
  type RatingTable,
} from '../../cocomo-engine';
import type { EstimatorFormValues } from '../../schemas/estimator.schema';
import { Tooltip } from './Tooltip';

interface RatingSelectProps<K extends string> {
  table: RatingTable<K>;
  /** Ruta del campo en el formulario, p. ej. "scaleFactors.PREC". */
  name: Path<EstimatorFormValues>;
}

/**
 * Select genérico para un driver (SF o EM).
 *
 * CLAVE: las opciones se generan con `allowedRatings(table)`, es decir desde
 * el rango propio de ESE driver. TIME mostrará 4 opciones; CPLX, 6. Nunca se
 * asume que los 22 selects tienen las mismas opciones.
 */
export function RatingSelect<K extends string>({ table, name }: RatingSelectProps<K>) {
  const { register } = useFormContext<EstimatorFormValues>();
  const options = allowedRatings(table);

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={name} className="flex items-center text-sm font-medium text-slate-700">
        <span className="font-mono text-xs font-semibold text-slate-500">{table.key}</span>
        <span className="ml-2">{table.label}</span>
        <Tooltip text={table.tooltip} />
      </label>
      <select
        id={name}
        {...register(name)}
        className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
      >
        {options.map((rating) => (
          <option key={rating} value={rating}>
            {RATING_LABELS[rating]} ({rating}) — {table.values[rating]?.toFixed(2)}
          </option>
        ))}
      </select>
    </div>
  );
}
