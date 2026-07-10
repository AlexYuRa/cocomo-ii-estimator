import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { EstimateBreakdown } from '../../cocomo-engine';
import { METRIC_COLORS } from '../../theme/colors';
import { effortCurveData, type EffortCurvePoint } from '../../utils/chartData';

function CurveTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: EffortCurvePoint }>;
}) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <div className="font-mono text-slate-800">{d.ksloc.toFixed(1)} KSLOC</div>
      <div className="font-mono text-slate-800">PM = {d.pm.toFixed(1)} pers-mes</div>
    </div>
  );
}

/**
 * Curva PM vs. tamaño con E y EAF fijos en los del proyecto. El punto marca el
 * proyecto actual. Con E > 1 la curva crece más que linealmente: la
 * deseconomía de escala de COCOMO II, el concepto central del exponente.
 */
export function EffortCurveChart({ breakdown }: { breakdown: EstimateBreakdown }) {
  const data = effortCurveData(breakdown);

  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 12, right: 24, left: 8, bottom: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis
          dataKey="ksloc"
          type="number"
          domain={[0, 'dataMax']}
          tick={{ fontSize: 11 }}
          tickFormatter={(v: number) => v.toFixed(0)}
          label={{ value: 'KSLOC', position: 'insideBottomRight', offset: -4, fontSize: 11, fill: '#64748b' }}
        />
        <YAxis
          tick={{ fontSize: 11 }}
          tickFormatter={(v: number) => v.toFixed(0)}
          label={{ value: 'PM', angle: -90, position: 'insideLeft', fontSize: 11, fill: '#64748b' }}
        />
        <Tooltip content={<CurveTooltip />} />
        <Line
          type="monotone"
          dataKey="pm"
          stroke={METRIC_COLORS.effort}
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
        <ReferenceDot
          x={breakdown.ksloc}
          y={breakdown.PM}
          r={5}
          fill={METRIC_COLORS.effort}
          stroke="#ffffff"
          strokeWidth={2}
          label={{ value: 'Tu proyecto', position: 'top', fontSize: 11, fill: '#334155' }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
