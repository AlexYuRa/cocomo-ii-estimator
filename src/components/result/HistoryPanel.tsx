import { Suspense, lazy } from 'react';
import { FileDown, FolderOpen, History, Trash2 } from 'lucide-react';
import { InlineMath } from 'react-katex';
import { RATING_LABELS, type Rating } from '../../cocomo-engine';
import type { EstimationRecord } from '../../services/historyStorage';
import { ConfirmButton } from '../ui/ConfirmButton';

// Recharts es pesado: el gráfico de comparación se carga de forma diferida.
const HistoryComparisonChart = lazy(() =>
  import('../charts/HistoryComparisonChart').then((m) => ({
    default: m.HistoryComparisonChart,
  })),
);

// jsPDF se carga bajo demanda al exportar (code-splitting).
async function handleExportRecord(record: EstimationRecord) {
  const { exportRecordPdf } = await import('../../services/pdfExport');
  await exportRecordPdf(record);
}

interface Props {
  records: ReadonlyArray<EstimationRecord>;
  /** Repuebla el formulario con este registro. */
  onLoad: (record: EstimationRecord) => void;
  onDelete: (id: string) => void;
  onClear: () => void;
}

/** Fecha legible en español a partir del ISO almacenado. */
function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString('es', { dateStyle: 'short', timeStyle: 'short' });
}

/** Lista compacta de niveles elegidos (p. ej. "PREC: Muy Bajo"). */
function LevelChips({ selections }: { selections: Record<string, Rating> }) {
  return (
    <div className="flex flex-wrap gap-1">
      {Object.entries(selections).map(([key, rating]) => (
        <span
          key={key}
          className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600"
          title={RATING_LABELS[rating]}
        >
          <span className="font-mono font-semibold text-slate-500">{key}</span> {rating}
        </span>
      ))}
    </div>
  );
}

function HistoryItem({
  record,
  onLoad,
  onDelete,
}: {
  record: EstimationRecord;
  onLoad: (record: EstimationRecord) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <li className="rounded-md border border-slate-200 bg-white p-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          {record.projectName && (
            <div className="text-sm font-semibold text-slate-800">{record.projectName}</div>
          )}
          <div className="text-xs text-slate-500">{formatDate(record.createdAt)}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-1 text-sm text-slate-700">
            <span>KSLOC</span>
            <span className="font-mono font-semibold">{record.ksloc}</span>
            <span className="text-slate-300">·</span>
            <InlineMath math="E" />
            <span className="font-mono">{record.E.toFixed(4)}</span>
            <span className="text-slate-300">·</span>
            <InlineMath math="EAF" />
            <span className="font-mono">{record.EAF.toFixed(3)}</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="font-mono text-lg font-semibold text-brand-700">
              {record.PM.toFixed(1)}
            </div>
            <div className="text-[10px] uppercase text-slate-500">pers-mes</div>
          </div>
          <button
            type="button"
            onClick={() => onLoad(record)}
            aria-label="Cargar esta estimación en el formulario"
            className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400"
          >
            <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Cargar
          </button>
          <button
            type="button"
            onClick={() => handleExportRecord(record)}
            aria-label="Exportar este registro a PDF"
            className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400"
          >
            <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
            PDF
          </button>
          <ConfirmButton
            onConfirm={() => onDelete(record.id)}
            icon={Trash2}
            aria-label="Eliminar registro"
            confirmLabel="¿Eliminar?"
            className="inline-flex items-center gap-1 rounded border px-2.5 py-1.5 text-xs transition-colors focus:outline-none focus:ring-2 focus:ring-red-300 border-slate-200 text-red-600 hover:bg-red-50"
            armedClassName="!border-red-300 !bg-red-50 font-semibold"
          >
            Eliminar
          </ConfirmButton>
        </div>
      </div>

      <details className="mt-2">
        <summary className="cursor-pointer text-xs font-medium text-slate-500">
          Ver niveles elegidos
        </summary>
        <div className="mt-2 space-y-2">
          <div>
            <div className="mb-1 flex items-center gap-1 text-[11px] font-semibold uppercase text-slate-500">
              Factores de Escala (<InlineMath math={`\\Sigma SF = ${record.sumaSF.toFixed(2)}`} />)
            </div>
            <LevelChips selections={record.scaleFactors} />
          </div>
          <div>
            <div className="mb-1 text-[11px] font-semibold uppercase text-slate-500">
              Multiplicadores de Esfuerzo
            </div>
            <LevelChips selections={record.effortMultipliers} />
          </div>
        </div>
      </details>
    </li>
  );
}

/** Panel de historial de estimaciones (persistido en localStorage). */
export function HistoryPanel({ records, onLoad, onDelete, onClear }: Props) {
  if (records.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          <History className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="max-w-sm text-sm text-slate-500">
          Aún no hay estimaciones guardadas. Cada cálculo se guarda automáticamente aquí.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Comparación PM/TDEV: solo tiene sentido con 2+ estimaciones. */}
      {records.length >= 2 && (
        <div className="rounded-md border border-slate-200 bg-white p-3">
          <h3 className="mb-1 text-sm font-semibold text-slate-700">
            Comparación de estimaciones
          </h3>
          <p className="mb-2 text-xs text-slate-500">
            Últimas {Math.min(records.length, 8)} estimaciones en orden cronológico. Cada
            serie usa su propio eje (izquierda: pers-mes; derecha: meses).
          </p>
          <Suspense
            fallback={
              <div className="flex h-[280px] items-center justify-center rounded-md bg-slate-100 text-xs text-slate-500">
                Cargando gráfico…
              </div>
            }
          >
            <HistoryComparisonChart records={records} />
          </Suspense>
        </div>
      )}

      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-500">
          {records.length} {records.length === 1 ? 'estimación guardada' : 'estimaciones guardadas'}
        </span>
        <ConfirmButton
          onConfirm={onClear}
          confirmLabel="¿Borrar todo el historial?"
          className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-xs font-medium text-red-600 hover:underline focus:outline-none focus:ring-2 focus:ring-red-300"
          armedClassName="rounded bg-red-50 font-semibold no-underline"
        >
          Borrar todo
        </ConfirmButton>
      </div>
      <ul className="space-y-2">
        {records.map((record) => (
          <HistoryItem key={record.id} record={record} onLoad={onLoad} onDelete={onDelete} />
        ))}
      </ul>
    </div>
  );
}
