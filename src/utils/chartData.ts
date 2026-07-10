import { calcularPM, estimate, estimateSchedule } from '../cocomo-engine';
import type { EstimateBreakdown } from '../cocomo-engine';
import type { EstimationRecord } from '../services/historyStorage';

/** Efecto de un Multiplicador de Esfuerzo respecto al Nominal (1.00). */
export type EmEffect = 'increase' | 'decrease' | 'neutral';

export interface ScaleFactorDatum {
  key: string;
  label: string;
  rating: string;
  value: number;
  /** Participación porcentual en ΣSF (para la "distribución"). */
  share: number;
}

export interface EffortMultiplierDatum {
  key: string;
  label: string;
  rating: string;
  value: number;
  effect: EmEffect;
}

/** Clasifica un EM: > 1 aumenta el esfuerzo, < 1 lo reduce, = 1 es neutro. */
export function emEffect(value: number): EmEffect {
  if (value > 1) return 'increase';
  if (value < 1) return 'decrease';
  return 'neutral';
}

/** Datos para el gráfico de distribución de los 5 Factores de Escala. */
export function scaleFactorChartData(b: EstimateBreakdown): ScaleFactorDatum[] {
  return b.scaleFactorLines.map((line) => ({
    key: line.key,
    label: line.label,
    rating: `${line.ratingLabel} (${line.rating})`,
    value: line.value,
    share: b.sumaSF > 0 ? (line.value / b.sumaSF) * 100 : 0,
  }));
}

/** Datos para el gráfico de comparación de los 17 Multiplicadores de Esfuerzo. */
export function effortMultiplierChartData(b: EstimateBreakdown): EffortMultiplierDatum[] {
  return b.effortMultiplierLines.map((line) => ({
    key: line.key,
    label: line.label,
    rating: `${line.ratingLabel} (${line.rating})`,
    value: line.value,
    effect: emEffect(line.value),
  }));
}

/**
 * Los 17 EM ordenados de mayor a menor impacto (valor descendente): arriba los
 * que más aumentan el esfuerzo, abajo los que más lo reducen.
 */
export function effortMultipliersByImpact(b: EstimateBreakdown): EffortMultiplierDatum[] {
  return [...effortMultiplierChartData(b)].sort((a, c) => c.value - a.value);
}

export interface EffortCurvePoint {
  ksloc: number;
  pm: number;
}

/**
 * Curva PM(size) con E y EAF FIJOS en los del proyecto: aísla el efecto del
 * tamaño y hace visible la (des)economía de escala del exponente E. El rango
 * va de ~0 a 2× el KSLOC del proyecto; con `points` impar el punto central
 * coincide exactamente con el proyecto actual.
 */
export function effortCurveData(b: EstimateBreakdown, points = 41): EffortCurvePoint[] {
  const step = (b.ksloc * 2) / (points - 1);
  const mid = (points - 1) / 2;
  const data: EffortCurvePoint[] = [];
  for (let i = 1; i < points; i++) {
    // i = mid usa el KSLOC exacto del proyecto (evita deriva de punto flotante).
    const k = i === mid ? b.ksloc : step * i;
    data.push({ ksloc: k, pm: calcularPM(k, b.E, b.EAF) });
  }
  return data;
}

export interface HistoryComparisonDatum {
  id: string;
  /** Etiqueta corta del eje X (KSLOC + fecha). */
  name: string;
  PM: number;
  TDEV: number;
}

/**
 * Compara las últimas `limit` estimaciones del historial (PM y TDEV).
 * Reconstruye cada desglose con el motor — el registro guarda selecciones, no
 * derivados de cronograma — y devuelve los datos en orden cronológico.
 */
export function historyComparisonData(
  records: ReadonlyArray<EstimationRecord>,
  limit = 8,
): HistoryComparisonDatum[] {
  return records
    .slice(0, limit)
    .map((record) => {
      const breakdown = estimate({
        ksloc: record.ksloc,
        scaleFactors: record.scaleFactors,
        effortMultipliers: record.effortMultipliers,
      });
      const schedule = estimateSchedule(breakdown);
      return {
        id: record.id,
        name: recordLabel(record),
        PM: Number(breakdown.PM.toFixed(1)),
        TDEV: Number(schedule.TDEV.toFixed(1)),
      };
    })
    .reverse(); // el historial guarda el más reciente primero; el eje X va cronológico
}

/** Etiqueta compacta de un registro para ejes/leyendas (nombre si existe). */
function recordLabel(record: EstimationRecord): string {
  const base = record.projectName?.trim() || `${record.ksloc} KSLOC`;
  const d = new Date(record.createdAt);
  const fecha = Number.isNaN(d.getTime())
    ? ''
    : ` · ${d.toLocaleDateString('es', { day: '2-digit', month: '2-digit' })}`;
  return `${base}${fecha}`;
}
