import { InlineMath } from 'react-katex';
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { EstimateBreakdown } from '../../cocomo-engine';
import { BRAND as SF_COLOR } from '../../theme/colors';
import { scaleFactorChartData, type ScaleFactorDatum } from '../../utils/chartData';

function SfTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: ScaleFactorDatum }>;
}) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <div className="font-semibold text-slate-700">
        {d.key} — {d.label}
      </div>
      <div className="text-slate-500">Nivel: {d.rating}</div>
      <div className="font-mono text-slate-800">Valor: {d.value.toFixed(2)}</div>
      <div className="flex items-center gap-1 text-slate-500">
        Participación en <InlineMath math="\Sigma SF" />: {d.share.toFixed(1)}%
      </div>
    </div>
  );
}

/** Distribución de los 5 Factores de Escala (valor de cada SF que alimenta ΣSF). */
export function ScaleFactorsChart({ breakdown }: { breakdown: EstimateBreakdown }) {
  const data = scaleFactorChartData(breakdown);

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 20, right: 8, left: -8, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
        <XAxis dataKey="key" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip content={<SfTooltip />} cursor={{ fill: '#f1f5f9' }} />
        <Bar dataKey="value" fill={SF_COLOR} radius={[4, 4, 0, 0]}>
          <LabelList
            dataKey="value"
            position="top"
            fontSize={11}
            formatter={(v: number | string) => Number(v).toFixed(2)}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
