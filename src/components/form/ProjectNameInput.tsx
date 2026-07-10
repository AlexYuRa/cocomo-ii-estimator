import { useFormContext } from 'react-hook-form';
import type { EstimatorFormInput } from '../../schemas/estimator.schema';
import { Tooltip } from './Tooltip';

/** Nombre del proyecto: metadato opcional que identifica la estimación. */
export function ProjectNameInput() {
  const {
    register,
    formState: { errors },
  } = useFormContext<EstimatorFormInput>();

  const error = errors.projectName?.message;

  return (
    <div className="max-w-md">
      <label htmlFor="projectName" className="flex items-center text-sm font-medium text-slate-700">
        Nombre del proyecto
        <span className="ml-1 text-xs font-normal text-slate-400">(opcional)</span>
        <Tooltip text="Identifica esta estimación en el historial y en los reportes exportados. No afecta al cálculo." />
      </label>
      <input
        id="projectName"
        type="text"
        maxLength={80}
        placeholder="Ej. Sistema de ventas v1"
        aria-invalid={error ? 'true' : 'false'}
        {...register('projectName')}
        className={`mt-1 w-full rounded-md border px-3 py-2 text-sm shadow-sm placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
          error ? 'border-red-400 focus:ring-red-300' : 'border-slate-300 focus:ring-brand-600'
        }`}
      />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
