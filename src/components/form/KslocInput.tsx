import { useFormContext } from 'react-hook-form';
import type { EstimatorFormValues } from '../../schemas/estimator.schema';
import { Tooltip } from './Tooltip';

/** Input numérico de tamaño (KSLOC). Validado por Zod vía el resolver. */
export function KslocInput() {
  const {
    register,
    formState: { errors },
  } = useFormContext<EstimatorFormValues>();

  const error = errors.ksloc?.message;

  return (
    <div className="max-w-xs">
      <label htmlFor="ksloc" className="flex items-center text-sm font-medium text-slate-700">
        KSLOC (miles de líneas de código)
        <Tooltip text="Tamaño estimado del software en miles de líneas de código fuente. Debe ser un número positivo." />
      </label>
      <input
        id="ksloc"
        type="number"
        step="any"
        min="0"
        inputMode="decimal"
        placeholder="Ej. 100"
        aria-invalid={error ? 'true' : 'false'}
        {...register('ksloc')}
        className={`mt-1 w-full rounded-md border px-3 py-2 text-sm shadow-sm placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
          error
            ? 'border-red-400 focus:ring-red-300'
            : 'border-slate-300 focus:ring-brand-600'
        }`}
      />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
