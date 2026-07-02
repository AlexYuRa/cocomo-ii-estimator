import { useState, type ReactNode } from 'react';
import { BlockMath, InlineMath } from 'react-katex';
import {
  calcularCosto,
  estimateSchedule,
  type EstimateBreakdown,
} from '../../cocomo-engine';
import { GENERAL_FORMULAS, fLatex, tdevLatex } from '../../utils/latexFormulas';

function Metric({ label, value, unit }: { label: ReactNode; value: string; unit?: string }) {
  return (
    <div className="rounded-md border border-slate-200 bg-white px-4 py-3">
      <div className="flex items-center gap-1 text-xs uppercase tracking-wide text-slate-500">
        {label}
      </div>
      <div className="mt-1 font-mono text-2xl font-semibold text-slate-800">
        {value}
        {unit && <span className="ml-1 text-sm font-normal text-slate-500">{unit}</span>}
      </div>
    </div>
  );
}

/**
 * Panel de tiempo de desarrollo (TDEV) y costo.
 * TDEV se deriva del esfuerzo sin entradas nuevas; el costo usa el costo mensual
 * por desarrollador que ingresa el usuario (estado local, no toca el formulario
 * principal porque no afecta al cálculo del modelo).
 */
export function ScheduleCostPanel({ breakdown }: { breakdown: EstimateBreakdown }) {
  const schedule = estimateSchedule(breakdown);
  const [costoMensual, setCostoMensual] = useState('');
  const [moneda, setMoneda] = useState('S/');

  const costoNum = Number(costoMensual);
  const costoValido = costoMensual.trim() !== '' && Number.isFinite(costoNum) && costoNum > 0;
  const costoTotal = costoValido ? calcularCosto(breakdown.PM, costoNum) : null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Metric
          label={<><span>Tiempo (</span><InlineMath math="TDEV" /><span>)</span></>}
          value={schedule.TDEV.toFixed(1)}
          unit="meses"
        />
        <Metric label="Personal promedio" value={schedule.avgStaff.toFixed(1)} unit="pers" />
        <Metric label={<InlineMath math="SCED\%" />} value={`${schedule.scedPercent}%`} />
      </div>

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
              onChange={(e) => setMoneda(e.target.value)}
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
              onChange={(e) => setCostoMensual(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-600"
            />
          </div>
        </div>

        {costoTotal !== null ? (
          <div className="mt-4 rounded-md border border-brand-200 bg-brand-50 px-4 py-3">
            <div className="text-xs uppercase tracking-wide text-slate-500">Costo total estimado</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-brand-800">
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
