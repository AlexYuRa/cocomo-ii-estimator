import { InlineMath } from 'react-katex';
import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { EstimateBreakdown } from '../../cocomo-engine';
import { EFFORT_COLORS as EFFECT_COLOR } from '../../theme/colors';
import {
  effortMultipliersByImpact,
  type EffortMultiplierDatum,
  type EmEffect,
} from '../../utils/chartData';

const EFFECT_LABEL: Record<EmEffect, string> = {
  increase: 'Aumenta el esfuerzo',
  decrease: 'Reduce el esfuerzo',
  neutral: 'Neutro',
};

const EFFECT_MATH: Record<EmEffect, string> = {
  increase: '(>1)',
  decrease: '(<1)',
  neutral: '(=1)',
};

function EmTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: EffortMultiplierDatum }>;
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
      <div className="flex items-center gap-1" style={{ color: EFFECT_COLOR[d.effect] }}>
        {EFFECT_LABEL[d.effect]} <InlineMath math={EFFECT_MATH[d.effect]} />
      </div>
    </div>
  );
}

/**
 * Comparación de los 17 Multiplicadores de Esfuerzo seleccionados.
 * Barras horizontales con línea de referencia en 1 (Nominal): a la derecha de la
 * línea aumentan el esfuerzo, a la izquierda lo reducen.
 */
export function EffortMultipliersChart({ breakdown }: { breakdown: EstimateBreakdown }) {
  const data = effortMultipliersByImpact(breakdown);
  const maxVal = Math.max(...data.map((d) => d.value), 1.2);

  return (
    <ResponsiveContainer width="100%" height={Math.max(380, data.length * 26)}>
      <BarChart layout="vertical" data={data} margin={{ top: 28, right: 28, left: 8, bottom: 4 }}>
        <XAxis type="number" domain={[0, Math.ceil(maxVal * 10) / 10]} tick={{ fontSize: 12 }} />
        <YAxis type="category" dataKey="key" width={48} tick={{ fontSize: 11 }} />
        <ReferenceLine
          x={1}
          stroke="#64748b"
          strokeDasharray="4 4"
          label={{ value: 'Nominal', position: 'top', fontSize: 10, fill: '#64748b' }}
        />
        <Tooltip content={<EmTooltip />} cursor={{ fill: '#f8fafc' }} />
        <Bar dataKey="value" radius={[0, 3, 3, 0]}>
          {data.map((d) => (
            <Cell key={d.key} fill={EFFECT_COLOR[d.effect]} />
          ))}
          <LabelList
            dataKey="value"
            position="right"
            fontSize={10}
            formatter={(v: number | string) => Number(v).toFixed(2)}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
