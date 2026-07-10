import {
  calcularCosto,
  estimateSchedule,
  type EstimateBreakdown,
  type FactorLine,
} from '../cocomo-engine';
import { downloadBlob } from './download';
import { exportFileName, hasCosto, resolveDate, type ExportMeta } from './exportMeta';

/**
 * Separador ';' porque Excel en configuración regional española usa la coma
 * como separador decimal (y por tanto ';' como separador de listas).
 */
const SEP = ';';

/** Escapa un campo CSV (comillas si contiene separador, comillas o saltos). */
function field(value: string | number): string {
  const s = String(value);
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function row(...cells: Array<string | number>): string {
  return cells.map(field).join(SEP);
}

/**
 * Construye el contenido CSV de una estimación (función pura, testeable).
 * Estructura de 4 columnas: Sección / Concepto / Detalle / Valor.
 */
export function buildEstimateCsv(breakdown: EstimateBreakdown, meta: ExportMeta = {}): string {
  const schedule = estimateSchedule(breakdown);
  const date = resolveDate(meta);
  const lines: string[] = [];

  lines.push(row('Sección', 'Concepto', 'Detalle', 'Valor'));
  lines.push(row('Metadatos', 'Modelo', 'COCOMO II Post-Architecture', ''));
  if (meta.projectName) lines.push(row('Metadatos', 'Proyecto', '', meta.projectName));
  lines.push(row('Metadatos', 'Fecha', '', date.toISOString()));
  lines.push(row('Metadatos', 'Constante A', 'calibración COCOMO II.2000', breakdown.A));
  lines.push(row('Metadatos', 'Constante B', 'calibración COCOMO II.2000', breakdown.B));

  lines.push(row('Entrada', 'Tamaño', 'KSLOC', breakdown.ksloc));

  const factor = (seccion: string) => (l: FactorLine<string>) =>
    lines.push(row(seccion, l.key, `${l.label} — ${l.ratingLabel} (${l.rating})`, l.value.toFixed(2)));
  breakdown.scaleFactorLines.forEach(factor('Factores de Escala'));
  lines.push(row('Factores de Escala', 'Suma SF', 'ΣSF', breakdown.sumaSF.toFixed(2)));
  lines.push(row('Factores de Escala', 'Exponente E', 'E = B + 0.01 × ΣSF', breakdown.E.toFixed(4)));

  breakdown.effortMultiplierLines.forEach(factor('Multiplicadores de Esfuerzo'));
  lines.push(row('Multiplicadores de Esfuerzo', 'EAF', 'producto de los 17 EM', breakdown.EAF.toFixed(4)));

  lines.push(row('Resultado', 'Esfuerzo PM', 'personas-mes', breakdown.PM.toFixed(1)));

  lines.push(row('Cronograma', 'Exponente F', 'F = D + 0.2 × (E − B)', schedule.F.toFixed(4)));
  lines.push(row('Cronograma', 'PM sin SCED', 'PM_NS', schedule.pmExcludingSced.toFixed(2)));
  lines.push(row('Cronograma', 'SCED%', 'compresión de cronograma', `${schedule.scedPercent}%`));
  lines.push(row('Cronograma', 'TDEV', 'meses', schedule.TDEV.toFixed(1)));
  lines.push(row('Cronograma', 'Personal promedio', 'PM / TDEV', schedule.avgStaff.toFixed(1)));

  if (hasCosto(meta)) {
    const moneda = meta.moneda ?? '';
    lines.push(row('Costo', 'Costo mensual por desarrollador', moneda, meta.costoMensual));
    lines.push(
      row('Costo', 'Costo total', `PM × costo mensual (${moneda})`,
        calcularCosto(breakdown.PM, meta.costoMensual).toFixed(2)),
    );
  }

  return lines.join('\r\n');
}

/** BOM UTF-8: sin él, Excel en Windows interpreta el CSV como ANSI y rompe las tildes. */
const BOM = String.fromCharCode(0xfeff);

/** Genera y descarga el CSV con BOM UTF-8 (para que Excel respete las tildes). */
export function exportEstimateCsv(breakdown: EstimateBreakdown, meta: ExportMeta = {}): void {
  const csv = BOM + buildEstimateCsv(breakdown, meta);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  downloadBlob(blob, exportFileName(meta, 'csv'));
}
