import { Suspense, lazy, type ReactNode } from 'react';
import { BlockMath, InlineMath } from 'react-katex';
import { EFFORT_COLORS } from '../../theme/colors';
import type { EstimateBreakdown, FactorLine } from '../../cocomo-engine';
import {
  GENERAL_FORMULAS,
  eLatex,
  eafLatex,
  pmLatex,
  sumaSFLatex,
} from '../../utils/latexFormulas';

// Recharts es pesado: los gráficos integrados se cargan de forma diferida,
// así no entran al bundle inicial aunque el paso a paso se renderice eager.
const ScaleFactorsChart = lazy(() =>
  import('../charts/ScaleFactorsChart').then((m) => ({ default: m.ScaleFactorsChart })),
);
const EffortMultipliersChart = lazy(() =>
  import('../charts/EffortMultipliersChart').then((m) => ({ default: m.EffortMultipliersChart })),
);
const EffortCurveChart = lazy(() =>
  import('../charts/EffortCurveChart').then((m) => ({ default: m.EffortCurveChart })),
);

interface Props {
  breakdown: EstimateBreakdown;
}

function ChartFallback({ height }: { height: number }) {
  return (
    <div
      className="flex items-center justify-center rounded-md bg-slate-100 text-xs text-slate-500"
      style={{ height }}
    >
      Cargando gráfico…
    </div>
  );
}

function LegendDot({ color, text }: { color: string; text: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-slate-600">
      <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: color }} />
      {text}
    </span>
  );
}

function FactorTable({
  title,
  lines,
}: {
  title: string;
  lines: ReadonlyArray<FactorLine<string>>;
}) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold text-slate-700">{title}</h3>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500">
            <th className="py-1 pr-2 font-medium">Driver</th>
            <th className="py-1 pr-2 font-medium">Nivel</th>
            <th className="py-1 text-right font-medium">Valor</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => (
            <tr key={line.key} className="border-b border-slate-100">
              <td className="py-1 pr-2">
                <span className="font-mono text-xs text-slate-500">{line.key}</span>{' '}
                <span className="text-slate-700">{line.label}</span>
              </td>
              <td className="py-1 pr-2 text-slate-600">
                {line.ratingLabel} ({line.rating})
              </td>
              <td className="py-1 text-right font-mono text-slate-800">
                {line.value.toFixed(2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Paso con fórmula general (BlockMath) + sustitución con números (InlineMath). */
function FormulaStep({
  label,
  general,
  substituted,
}: {
  label: string;
  general: string;
  substituted: string;
}) {
  return (
    <div className="space-y-2 rounded-md bg-slate-50 px-3 py-3">
      <div className="text-sm font-semibold text-slate-700">{label}</div>
      <div className="text-slate-800">
        <BlockMath math={general} />
      </div>
      <div className="overflow-x-auto text-slate-700">
        <InlineMath math={substituted} />
      </div>
    </div>
  );
}

/**
 * Desglose paso a paso con los gráficos de comparación INTEGRADOS en cada paso:
 * Size → SF (detalle + mini gráfico) → ΣSF → E → EM (detalle + gráfico ordenado
 * por impacto) → EAF → fórmula final → PM. Notación matemática real (KaTeX).
 */
export function StepByStepBreakdown({ breakdown }: Props) {
  const { ksloc, scaleFactorLines, sumaSF, effortMultiplierLines } = breakdown;

  return (
    <div className="space-y-5">
      <div className="rounded-md bg-slate-50 px-3 py-3">
        <div className="mb-1 text-sm font-semibold text-slate-700">1. Tamaño ingresado</div>
        <InlineMath math={`Size = ${ksloc}\\ \\text{KSLOC}`} />
      </div>

      {/* Paso 2: Factores de Escala — tabla + gráfico lado a lado */}
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <FactorTable title="2. Factores de Escala (SF)" lines={scaleFactorLines} />
        <div className="rounded-md border border-slate-200 bg-white p-3">
          <Suspense fallback={<ChartFallback height={260} />}>
            <ScaleFactorsChart breakdown={breakdown} />
          </Suspense>
        </div>
      </div>

      <FormulaStep
        label={`Suma de Factores de Escala (ΣSF = ${sumaSF.toFixed(2)})`}
        general={GENERAL_FORMULAS.sumaSF}
        substituted={sumaSFLatex(breakdown)}
      />
      <FormulaStep
        label="3. Exponente de escala E"
        general={GENERAL_FORMULAS.E}
        substituted={eLatex(breakdown)}
      />

      {/* Paso 4: Multiplicadores de Esfuerzo — tabla + gráfico lado a lado */}
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <FactorTable title="4. Multiplicadores de Esfuerzo (EM)" lines={effortMultiplierLines} />
        <div className="rounded-md border border-slate-200 bg-white p-3">
          <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1">
            <LegendDot color={EFFORT_COLORS.increase} text={<>Aumenta el esfuerzo <InlineMath math="(>1)" /></>} />
            <LegendDot color={EFFORT_COLORS.decrease} text={<>Reduce el esfuerzo <InlineMath math="(<1)" /></>} />
            <LegendDot color={EFFORT_COLORS.neutral} text={<>Neutro <InlineMath math="(=1)" /></>} />
          </div>
          <p className="mb-2 text-xs text-slate-500">Ordenados de mayor a menor impacto.</p>
          <Suspense fallback={<ChartFallback height={420} />}>
            <EffortMultipliersChart breakdown={breakdown} />
          </Suspense>
        </div>
      </div>

      <FormulaStep
        label={`Producto de Multiplicadores de Esfuerzo (${effortMultiplierLines.length} EM)`}
        general={GENERAL_FORMULAS.EAF}
        substituted={eafLatex(breakdown)}
      />

      {/* Paso 5: esfuerzo final — fórmula + curva PM vs tamaño lado a lado */}
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <FormulaStep
          label="5. Esfuerzo final (PM)"
          general={GENERAL_FORMULAS.PM}
          substituted={pmLatex(breakdown)}
        />
        <div className="rounded-md border border-slate-200 bg-white p-3">
          <h3 className="mb-1 text-sm font-semibold text-slate-700">
            Esfuerzo vs. tamaño (con tus <InlineMath math="E" /> y <InlineMath math="EAF" />)
          </h3>
          <p className="mb-2 text-xs text-slate-500">
            {breakdown.E > 1 ? (
              <>
                Con <InlineMath math={`E = ${breakdown.E.toFixed(4)} > 1`} /> hay{' '}
                <strong>deseconomía de escala</strong>: duplicar el tamaño más que duplica
                el esfuerzo.
              </>
            ) : (
              <>
                Con <InlineMath math={`E = ${breakdown.E.toFixed(4)} \\le 1`} /> hay{' '}
                <strong>economía de escala</strong>: el esfuerzo crece más lento que el
                tamaño.
              </>
            )}
          </p>
          <Suspense fallback={<ChartFallback height={260} />}>
            <EffortCurveChart breakdown={breakdown} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
