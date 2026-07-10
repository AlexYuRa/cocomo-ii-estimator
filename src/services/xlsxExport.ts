import type { Workbook, Worksheet } from 'exceljs';
import {
  calcularCosto,
  estimateSchedule,
  type EstimateBreakdown,
  type FactorLine,
} from '../cocomo-engine';
import { downloadBlob } from './download';
import { exportFileName, hasCosto, resolveDate, type ExportMeta } from './exportMeta';

const XLSX_MIME =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Gris de encabezados de tabla (slate-700, igual que el PDF). */
const HEAD_FILL: import('exceljs').Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF334155' },
};

function headerRow(ws: Worksheet, labels: string[]): void {
  const row = ws.addRow(labels);
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = HEAD_FILL;
  });
}

function factorSheet(
  ws: Worksheet,
  lines: ReadonlyArray<FactorLine<string>>,
  totalLabel: string,
  totalValue: number,
): void {
  ws.columns = [
    { key: 'key', width: 10 },
    { key: 'label', width: 42 },
    { key: 'nivel', width: 22 },
    { key: 'valor', width: 10 },
  ];
  headerRow(ws, ['Driver', 'Descripción', 'Nivel', 'Valor']);
  for (const l of lines) {
    ws.addRow([l.key, l.label, `${l.ratingLabel} (${l.rating})`, l.value]).getCell(4).numFmt =
      '0.00';
  }
  const total = ws.addRow(['', '', totalLabel, totalValue]);
  total.font = { bold: true };
  total.getCell(4).numFmt = '0.0000';
}

/**
 * Construye el libro Excel de una estimación (sin descargarlo): hojas
 * Resumen / Factores de Escala / Multiplicadores / Cronograma y Costo.
 * Separar el armado de la descarga permite testearlo en Node.
 */
export async function buildEstimateWorkbook(
  breakdown: EstimateBreakdown,
  meta: ExportMeta = {},
): Promise<Workbook> {
  // Carga diferida: ExcelJS solo se descarga cuando el usuario exporta.
  const { Workbook } = await import('exceljs');
  const schedule = estimateSchedule(breakdown);
  const wb = new Workbook();
  wb.creator = 'Estimador COCOMO II';
  wb.created = resolveDate(meta);

  // --- Hoja 1: Resumen ---
  const resumen = wb.addWorksheet('Resumen');
  resumen.columns = [{ width: 34 }, { width: 26 }];
  const title = resumen.addRow(['Estimación COCOMO II — Post-Architecture']);
  title.font = { bold: true, size: 14 };
  if (meta.projectName) {
    resumen.addRow(['Proyecto', meta.projectName]).font = { bold: true };
  }
  resumen.addRow(['Fecha', resolveDate(meta).toLocaleString('es')]);
  resumen.addRow([]);
  const kv: Array<[string, number | string, string?]> = [
    ['Tamaño (KSLOC)', breakdown.ksloc],
    ['Constante A', breakdown.A, '0.00'],
    ['Constante B', breakdown.B, '0.00'],
    ['Suma de Factores de Escala (ΣSF)', breakdown.sumaSF, '0.00'],
    ['Exponente E', breakdown.E, '0.0000'],
    ['EAF (producto de los 17 EM)', breakdown.EAF, '0.0000'],
    ['Esfuerzo PM (personas-mes)', breakdown.PM, '0.0'],
    ['Tiempo TDEV (meses)', schedule.TDEV, '0.0'],
    ['Personal promedio', schedule.avgStaff, '0.0'],
  ];
  if (hasCosto(meta)) {
    kv.push([`Costo mensual por desarrollador (${meta.moneda ?? ''})`, meta.costoMensual, '#,##0.00']);
    kv.push([
      `Costo total estimado (${meta.moneda ?? ''})`,
      calcularCosto(breakdown.PM, meta.costoMensual),
      '#,##0.00',
    ]);
  }
  for (const [label, value, fmt] of kv) {
    const r = resumen.addRow([label, value]);
    r.getCell(1).font = { bold: true };
    if (fmt) r.getCell(2).numFmt = fmt;
  }

  // --- Hoja 2 y 3: factores ---
  factorSheet(
    wb.addWorksheet('Factores de Escala'),
    breakdown.scaleFactorLines,
    'ΣSF',
    breakdown.sumaSF,
  );
  factorSheet(
    wb.addWorksheet('Multiplicadores'),
    breakdown.effortMultiplierLines,
    'EAF (producto)',
    breakdown.EAF,
  );

  // --- Hoja 4: Cronograma y costo ---
  const crono = wb.addWorksheet('Cronograma y Costo');
  crono.columns = [{ width: 34 }, { width: 20 }, { width: 40 }];
  headerRow(crono, ['Concepto', 'Valor', 'Fórmula / detalle']);
  const cronoRows: Array<[string, number | string, string, string?]> = [
    ['Exponente de cronograma F', schedule.F, 'F = D + 0.2 × (E − B); D = 0.28', '0.0000'],
    ['PM sin SCED (PM_NS)', schedule.pmExcludingSced, 'PM / EM_SCED', '0.00'],
    ['SCED%', `${schedule.scedPercent}%`, 'compresión/expansión del cronograma'],
    ['TDEV (meses)', schedule.TDEV, 'TDEV = C × PM_NS^F × SCED%/100; C = 3.67', '0.0'],
    ['Personal promedio', schedule.avgStaff, 'PM / TDEV', '0.0'],
  ];
  if (hasCosto(meta)) {
    cronoRows.push([
      `Costo total (${meta.moneda ?? ''})`,
      calcularCosto(breakdown.PM, meta.costoMensual),
      'PM × costo mensual',
      '#,##0.00',
    ]);
  }
  for (const [label, value, detail, fmt] of cronoRows) {
    const r = crono.addRow([label, value, detail]);
    if (fmt) r.getCell(2).numFmt = fmt;
  }

  return wb;
}

/** Genera y descarga el .xlsx de la estimación. */
export async function exportEstimateXlsx(
  breakdown: EstimateBreakdown,
  meta: ExportMeta = {},
): Promise<void> {
  const wb = await buildEstimateWorkbook(breakdown, meta);
  const buffer = await wb.xlsx.writeBuffer();
  downloadBlob(new Blob([buffer], { type: XLSX_MIME }), exportFileName(meta, 'xlsx'));
}
