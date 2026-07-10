import { BlockMath, InlineMath } from 'react-katex';
import type { EstimateBreakdown, ScheduleBreakdown } from '../../cocomo-engine';
import { GENERAL_FORMULAS, fLatex, tdevLatex } from '../../utils/latexFormulas';

interface Props {
  breakdown: EstimateBreakdown;
  schedule: ScheduleBreakdown;
  moneda: string;
  onMonedaChange: (value: string) => void;
  costoMensual: string;
  onCostoMensualChange: (value: string) => void;
  /** Costo total ya calculado por el padre (null si la entrada no es válida). */
  costoTotal: number | null;
}

/**
 * Detalle del cronograma (fórmulas F y TDEV con notación real) y entrada de
 * costo. Componente CONTROLADO: el estado del costo vive en el padre para que
 * la tarjeta de costo del resumen y este panel nunca se desincronicen.
 */
export function ScheduleCostPanel({
  breakdown,
  schedule,
  moneda,
  onMonedaChange,
  costoMensual,
  onCostoMensualChange,
  costoTotal,
}: Props) {
  const costoNum = Number(costoMensual);

  return (
    <div className="space-y-4">
      {/* Fórmulas del cronograma con notación real */}
      <div className="space-y-3">
        <div className="space-y-2 rounded-md bg-slate-50 px-3 py-3">
          <div className="text-sm font-semibold text-slate-700">Exponente de cronograma F</div>
          <BlockMath math={GENERAL_FORMULAS.F} />
          <div className="overflow-x-auto">
            <InlineMath math={fLatex(breakdown, schedule)} />
          </div>
        </div>
        <div className="space-y-2 rounded-md bg-slate-50 px-3 py-3">
          <div className="text-sm font-semibold text-slate-700">Tiempo de desarrollo TDEV</div>
          <BlockMath math={GENERAL_FORMULAS.TDEV} />
          <div className="overflow-x-auto">
            <InlineMath math={tdevLatex(schedule)} />
          </div>
          <p className="flex flex-wrap items-center gap-x-1 text-xs text-slate-500">
            <InlineMath math={`PM_{NS} = ${schedule.pmExcludingSced.toFixed(2)}`} /> pers-mes
            (esfuerzo sin el multiplicador SCED).
          </p>
        </div>
      </div>

      {/* Costo */}
      <div className="rounded-md border border-slate-200 bg-white p-4">
        <h3 className="text-sm font-semibold text-slate-700">Costo estimado</h3>
        <p className="mb-3 text-xs text-slate-500">Costo = PM × costo mensual por desarrollador.</p>
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-24">
            <label htmlFor="moneda" className="block text-xs font-medium text-slate-600">
              Moneda
            </label>
            <input
              id="moneda"
              type="text"
              value={moneda}
              onChange={(e) => onMonedaChange(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
            />
          </div>
          <div className="w-56">
            <label htmlFor="costoMensual" className="block text-xs font-medium text-slate-600">
              Costo mensual por desarrollador
            </label>
            <input
              id="costoMensual"
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              placeholder="Ej. 5000"
              value={costoMensual}
              onChange={(e) => onCostoMensualChange(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-600"
            />
          </div>
        </div>

        {costoTotal !== null ? (
          <div className="mt-4 rounded-md border border-blue-200 bg-blue-50 px-4 py-3">
            <div className="text-xs uppercase tracking-wide text-slate-500">Costo total estimado</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-blue-800">
              {moneda} {costoTotal.toLocaleString('es', { maximumFractionDigits: 2 })}
            </div>
            <div className="mt-1 font-mono text-xs text-slate-500">
              {breakdown.PM.toFixed(1)} PM × {moneda} {costoNum.toLocaleString('es')} ={' '}
              {moneda} {costoTotal.toLocaleString('es', { maximumFractionDigits: 2 })}
            </div>
          </div>
        ) : (
          <p className="mt-3 text-xs text-slate-500">
            Ingresa un costo mensual positivo para ver el costo total.
          </p>
        )}
      </div>
    </div>
  );
}
