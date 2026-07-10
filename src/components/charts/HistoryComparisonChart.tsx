import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { METRIC_COLORS } from '../../theme/colors';
import type { EstimationRecord } from '../../services/historyStorage';
import { historyComparisonData, type HistoryComparisonDatum } from '../../utils/chartData';

function ComparisonTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: HistoryComparisonDatum }>;
}) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <div className="font-semibold text-slate-700">{d.name}</div>
      <div className="font-mono" style={{ color: METRIC_COLORS.effort }}>
        PM = {d.PM.toFixed(1)} pers-mes
      </div>
      <div className="font-mono" style={{ color: METRIC_COLORS.duration }}>
        TDEV = {d.TDEV.toFixed(1)} meses
      </div>
    </div>
  );
}

/**
 * Comparación de las últimas estimaciones del historial. PM y TDEV tienen
 * unidades distintas, así que cada serie usa SU PROPIO eje Y (izquierda:
 * pers-mes; derecha: meses) — nunca comparten escala.
 */
export function HistoryComparisonChart({
  records,
}: {
  records: ReadonlyArray<EstimationRecord>;
}) {
  const data = historyComparisonData(records);

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
        <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} />
        <YAxis
          yAxisId="pm"
          tick={{ fontSize: 11 }}
          label={{ value: 'PM (pers-mes)', angle: -90, position: 'insideLeft', fontSize: 10, fill: '#64748b' }}
        />
        <YAxis
          yAxisId="tdev"
          orientation="right"
          tick={{ fontSize: 11 }}
          label={{ value: 'TDEV (meses)', angle: 90, position: 'insideRight', fontSize: 10, fill: '#64748b' }}
        />
        <Tooltip content={<ComparisonTooltip />} cursor={{ fill: '#f8fafc' }} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar yAxisId="pm" dataKey="PM" name="Esfuerzo (PM)" fill={METRIC_COLORS.effort} radius={[3, 3, 0, 0]} />
        <Bar yAxisId="tdev" dataKey="TDEV" name="Duración (TDEV)" fill={METRIC_COLORS.duration} radius={[3, 3, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
