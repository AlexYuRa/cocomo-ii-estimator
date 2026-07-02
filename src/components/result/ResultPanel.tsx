import type { ReactNode } from 'react';
import { InlineMath } from 'react-katex';
import type { EstimateBreakdown } from '../../cocomo-engine';
import { ScheduleCostPanel } from './ScheduleCostPanel';

// jsPDF es pesado; se carga bajo demanda al exportar (code-splitting).
async function handleExport(breakdown: EstimateBreakdown) {
  const { exportEstimatePdf } = await import('../../services/pdfExport');
  await exportEstimatePdf(breakdown);
}

interface Props {
  breakdown: EstimateBreakdown | null;
}

function Metric({
  label,
  value,
  unit,
  highlight = false,
}: {
  label: ReactNode;
  value: string;
  unit?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-md border px-4 py-3 ${
        highlight ? 'border-brand-200 bg-brand-50' : 'border-slate-200 bg-white'
      }`}
    >
      <div className="flex items-center gap-1 text-xs uppercase tracking-wide text-slate-500">
        {label}
      </div>
      <div
        className={`mt-1.5 font-mono text-2xl font-semibold leading-none ${
          highlight ? 'text-brand-800' : 'text-slate-800'
        }`}
      >
        {value}
      </div>
      {unit && <div className="mt-1 text-xs text-slate-500">{unit}</div>}
    </div>
  );
}

/** Resumen del resultado: métricas principales + tiempo/costo + exportar. */
export function ResultPanel({ breakdown }: Props) {
  if (!breakdown) {
    return (
      <p className="text-sm text-slate-500">
        Completa el formulario y presiona <strong>Calcular</strong> para ver el resultado.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Metric
          label={<><span>Esfuerzo (</span><InlineMath math="PM" /><span>)</span></>}
          value={breakdown.PM.toFixed(1)}
          unit="pers-mes"
          highlight
        />
        <Metric label={<><span>Exponente</span><InlineMath math="E" /></>} value={breakdown.E.toFixed(4)} />
        <Metric label={<InlineMath math="\Sigma SF" />} value={breakdown.sumaSF.toFixed(2)} />
        <Metric label={<InlineMath math="EAF" />} value={breakdown.EAF.toFixed(4)} />
      </div>

      <div className="border-t border-slate-200 pt-5">
        <h3 className="mb-4 text-sm font-semibold text-slate-700">Tiempo de desarrollo y costo</h3>
        <ScheduleCostPanel breakdown={breakdown} />
      </div>

      <div className="border-t border-slate-200 pt-5">
        <button
          type="button"
          onClick={() => handleExport(breakdown)}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2"
        >
          Exportar PDF
        </button>
      </div>
    </div>
  );
}
