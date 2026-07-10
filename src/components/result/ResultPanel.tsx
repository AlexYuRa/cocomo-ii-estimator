import {
  CalendarClock,
  Calculator,
  FileDown,
  FileSpreadsheet,
  FileText,
  Gauge,
  Users,
  Wallet,
} from 'lucide-react';
import { InlineMath } from 'react-katex';
import {
  calcularCosto,
  estimateSchedule,
  type EstimateBreakdown,
} from '../../cocomo-engine';
import type { ExportMeta } from '../../services/exportMeta';
import { MetricCard } from '../ui/MetricCard';
import { ScheduleCostPanel } from './ScheduleCostPanel';

type ExportFormat = 'pdf' | 'xlsx' | 'csv';

// Los exportadores son pesados (jsPDF, ExcelJS); se cargan bajo demanda.
async function handleExport(format: ExportFormat, breakdown: EstimateBreakdown, meta: ExportMeta) {
  if (format === 'pdf') {
    const { exportEstimatePdf } = await import('../../services/pdfExport');
    await exportEstimatePdf(breakdown, meta);
  } else if (format === 'xlsx') {
    const { exportEstimateXlsx } = await import('../../services/xlsxExport');
    await exportEstimateXlsx(breakdown, meta);
  } else {
    const { exportEstimateCsv } = await import('../../services/csvExport');
    exportEstimateCsv(breakdown, meta);
  }
}

interface Props {
  breakdown: EstimateBreakdown | null;
  projectName: string;
  moneda: string;
  onMonedaChange: (value: string) => void;
  costoMensual: string;
  onCostoMensualChange: (value: string) => void;
}

function ExportButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof FileDown;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Exportar a ${label}`}
      className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2"
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      {label}
    </button>
  );
}

/** Formato compacto para la tarjeta de costo (el exacto va en el panel de costo). */
function formatCostoCompacto(moneda: string, costo: number): string {
  const num = costo.toLocaleString('es', {
    notation: costo >= 1_000_000 ? 'compact' : 'standard',
    maximumFractionDigits: costo >= 1_000_000 ? 2 : 0,
  });
  return `${moneda} ${num}`;
}

/**
 * Resumen del resultado. Jerarquía en dos niveles:
 * 1) las 4 métricas de decisión (esfuerzo, duración, equipo, costo), cada una
 *    con su color e icono propios;
 * 2) los valores intermedios del modelo (E, ΣSF, EAF, SCED%) en tarjetas
 *    compactas neutras.
 * El costo vive aquí (estado local) porque no afecta al cálculo del modelo.
 */
export function ResultPanel({
  breakdown,
  projectName,
  moneda,
  onMonedaChange,
  costoMensual,
  onCostoMensualChange,
}: Props) {
  if (!breakdown) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          <Calculator className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="max-w-xs text-sm text-slate-500">
          Completa el formulario y presiona <strong>Calcular</strong> para ver el esfuerzo,
          la duración, el equipo y el costo estimados.
        </p>
      </div>
    );
  }

  const schedule = estimateSchedule(breakdown);
  const costoNum = Number(costoMensual);
  const costoValido = costoMensual.trim() !== '' && Number.isFinite(costoNum) && costoNum > 0;
  const costoTotal = costoValido ? calcularCosto(breakdown.PM, costoNum) : null;
  const exportMeta: ExportMeta = {
    projectName,
    ...(costoValido ? { costoMensual: costoNum, moneda } : {}),
  };

  return (
    <div className="space-y-6">
      {projectName && (
        <p className="text-sm font-medium text-slate-600">
          Proyecto: <span className="font-semibold text-slate-800">{projectName}</span>
        </p>
      )}
      {/* Nivel 1: métricas de decisión, cada una con su color e icono. */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <MetricCard
          label={<><span>Esfuerzo (</span><InlineMath math="PM" /><span>)</span></>}
          value={breakdown.PM.toFixed(1)}
          unit="pers-mes"
          icon={Gauge}
          tone="effort"
        />
        <MetricCard
          label={<><span>Duración (</span><InlineMath math="TDEV" /><span>)</span></>}
          value={schedule.TDEV.toFixed(1)}
          unit="meses"
          icon={CalendarClock}
          tone="duration"
        />
        <MetricCard
          label="Equipo promedio"
          value={schedule.avgStaff.toFixed(1)}
          unit="personas"
          icon={Users}
          tone="team"
        />
        <MetricCard
          label="Costo estimado"
          value={costoTotal !== null ? formatCostoCompacto(moneda, costoTotal) : '—'}
          hint={costoTotal === null ? 'Ingresa el costo mensual más abajo.' : undefined}
          icon={Wallet}
          tone="cost"
        />
      </div>

      {/* Nivel 2: valores intermedios del modelo. */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <MetricCard size="sm" label={<><span>Exponente</span><InlineMath math="E" /></>} value={breakdown.E.toFixed(4)} />
        <MetricCard size="sm" label={<InlineMath math="\Sigma SF" />} value={breakdown.sumaSF.toFixed(2)} />
        <MetricCard size="sm" label={<InlineMath math="EAF" />} value={breakdown.EAF.toFixed(4)} />
        <MetricCard size="sm" label={<InlineMath math="SCED\%" />} value={`${schedule.scedPercent}%`} />
      </div>

      <div className="border-t border-slate-200 pt-5">
        <h3 className="mb-4 text-sm font-semibold text-slate-700">
          Cronograma y costo en detalle
        </h3>
        <ScheduleCostPanel
          breakdown={breakdown}
          schedule={schedule}
          moneda={moneda}
          onMonedaChange={onMonedaChange}
          costoMensual={costoMensual}
          onCostoMensualChange={onCostoMensualChange}
          costoTotal={costoTotal}
        />
      </div>

      <div className="border-t border-slate-200 pt-5">
        <h3 className="mb-3 text-sm font-semibold text-slate-700">Exportar reporte</h3>
        <div className="flex flex-wrap gap-2">
          <ExportButton
            icon={FileDown}
            label="PDF"
            onClick={() => handleExport('pdf', breakdown, exportMeta)}
          />
          <ExportButton
            icon={FileSpreadsheet}
            label="Excel"
            onClick={() => handleExport('xlsx', breakdown, exportMeta)}
          />
          <ExportButton
            icon={FileText}
            label="CSV"
            onClick={() => handleExport('csv', breakdown, exportMeta)}
          />
        </div>
      </div>
    </div>
  );
}
