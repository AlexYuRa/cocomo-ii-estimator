import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  calcularCosto,
  estimate,
  estimateSchedule,
  type EstimateBreakdown,
  type FactorLine,
} from '../cocomo-engine';
import { GENERAL_FORMULAS, eLatex, fLatex, pmLatex, tdevLatex } from '../utils/latexFormulas';
import { effortMultipliersByImpact } from '../utils/chartData';
import { exportFileName, hasCosto, resolveDate, type ExportMeta } from './exportMeta';
import type { EstimationRecord } from './historyStorage';

const MARGIN_X = 40;
const PAGE_BOTTOM = 40;

/** Colores RGB de los gráficos del PDF (mismos que la UI: theme/colors.ts). */
const CHART_RGB = {
  brand: [161, 82, 38],
  increase: [220, 38, 38],
  decrease: [22, 163, 74],
  neutral: [148, 163, 184],
} as const;

type Rgb = readonly [number, number, number];

/**
 * Genera y descarga un PDF. Las TABLAS van como texto nativo (seleccionable);
 * las FÓRMULAS se renderizan con KaTeX y se incrustan como imagen nítida, porque
 * jsPDF no soporta LaTeX y sus fuentes no tienen Σ/∏ ni superíndices.
 *
 * Es asíncrono porque la rasterización de KaTeX (html2canvas) lo es.
 */
export async function exportEstimatePdf(
  breakdown: EstimateBreakdown,
  meta: ExportMeta = {},
): Promise<void> {
  const doc = await buildEstimateDoc(breakdown, meta);
  doc.save(exportFileName(meta, 'pdf'));
}

/** Reconstruye el desglose desde un registro guardado y exporta su PDF. */
export async function exportRecordPdf(record: EstimationRecord): Promise<void> {
  const breakdown = estimate({
    ksloc: record.ksloc,
    scaleFactors: record.scaleFactors,
    effortMultipliers: record.effortMultipliers,
  });
  await exportEstimatePdf(breakdown, {
    createdAt: record.createdAt,
    projectName: record.projectName,
    costoMensual: record.costoMensual,
    moneda: record.moneda,
  });
}

/**
 * Construye (sin descargar) el documento PDF. Separar el "armado" del "guardado"
 * permite testear la generación sin disparar la descarga del navegador.
 */
export async function buildEstimateDoc(
  breakdown: EstimateBreakdown,
  meta: ExportMeta = {},
): Promise<jsPDF> {
  const date = resolveDate(meta);
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const maxWidth = doc.internal.pageSize.getWidth() - 2 * MARGIN_X;
  const schedule = estimateSchedule(breakdown);
  let y = 48;

  // --- Encabezado ---
  doc.setFont('helvetica', 'bold').setFontSize(16);
  doc.text('Estimación COCOMO II — Post-Architecture', MARGIN_X, y);
  y += 18;
  if (meta.projectName) {
    doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(60);
    doc.text(`Proyecto: ${meta.projectName}`, MARGIN_X, y);
    y += 16;
  }
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(110);
  doc.text(`Fecha: ${formatDate(date)}`, MARGIN_X, y);
  doc.text('Modelo: Post-Architecture · A = 2.94 · B = 0.91', MARGIN_X, y + 13);
  doc.setTextColor(0);
  y += 34;

  // --- Tamaño ---
  doc.setFont('helvetica', 'bold').setFontSize(11);
  doc.text(`1. Tamaño:  KSLOC = ${breakdown.ksloc}`, MARGIN_X, y);
  y += 14;

  // --- Factores de Escala: tabla nativa + gráfico + fórmulas (imagen) ---
  y = factorTable(doc, '2. Factores de Escala', breakdown.scaleFactorLines, y);
  y = drawBars(
    doc,
    'Valores de los Factores de Escala',
    breakdown.scaleFactorLines.map((l) => ({ label: l.key, value: l.value, color: CHART_RGB.brand })),
    y,
  );
  y = await addFormula(doc, `${GENERAL_FORMULAS.sumaSF} = ${breakdown.sumaSF.toFixed(2)}`, y, maxWidth);
  y = await addFormula(doc, eLatex(breakdown), y, maxWidth);

  // --- Multiplicadores de Esfuerzo: tabla nativa + gráfico + fórmula (imagen) ---
  y = factorTable(doc, '3. Multiplicadores de Esfuerzo', breakdown.effortMultiplierLines, y + 6);
  y = drawBars(
    doc,
    'Multiplicadores por impacto (rojo: aumenta el esfuerzo; verde: lo reduce; gris: neutro)',
    effortMultipliersByImpact(breakdown).map((d) => ({
      label: d.key,
      value: d.value,
      color: CHART_RGB[d.effect],
    })),
    y,
    { reference: 1 },
  );
  y = await addFormula(doc, `${GENERAL_FORMULAS.EAF} = ${breakdown.EAF.toFixed(4)}`, y, maxWidth);

  // --- Resultado de esfuerzo ---
  y = await addFormula(doc, pmLatex(breakdown), y + 6, maxWidth);
  y = ensureSpace(doc, y, 22);
  doc.setFont('helvetica', 'bold').setFontSize(13).setTextColor(0);
  doc.text(`Esfuerzo estimado: ${breakdown.PM.toFixed(1)} personas-mes`, MARGIN_X, y + 4);
  y += 26;

  // --- Cronograma (TDEV) ---
  y = ensureSpace(doc, y, 20);
  doc.setFont('helvetica', 'bold').setFontSize(11);
  doc.text('4. Tiempo de desarrollo (TDEV)', MARGIN_X, y);
  y += 14;
  y = await addFormula(doc, fLatex(breakdown, schedule), y, maxWidth);
  y = await addFormula(doc, tdevLatex(schedule), y, maxWidth);
  y = ensureSpace(doc, y, 20);
  doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(0);
  doc.text(
    `Tiempo: ${schedule.TDEV.toFixed(1)} meses  ·  Personal promedio: ${schedule.avgStaff.toFixed(1)} personas`,
    MARGIN_X,
    y + 4,
  );
  y += 26;

  // --- Costo (solo si el usuario definió un costo mensual) ---
  if (hasCosto(meta)) {
    const moneda = meta.moneda ?? '';
    const costoTotal = calcularCosto(breakdown.PM, meta.costoMensual);
    y = ensureSpace(doc, y, 46);
    doc.setFont('helvetica', 'bold').setFontSize(11);
    doc.text('5. Costo estimado', MARGIN_X, y);
    y += 14;
    doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(60);
    doc.text(
      `Costo = PM × costo mensual = ${breakdown.PM.toFixed(1)} × ${moneda} ${fmtMoney(meta.costoMensual)}`,
      MARGIN_X,
      y,
    );
    y += 16;
    doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(0);
    doc.text(`Costo total estimado: ${moneda} ${fmtMoney(costoTotal)}`, MARGIN_X, y);
  }

  return doc;
}

function fmtMoney(n: number): string {
  return n.toLocaleString('es', { maximumFractionDigits: 2 });
}

// ---------- render de fórmulas (KaTeX → imagen) ----------

interface FormulaImage {
  dataUrl: string;
  /** Dimensiones ya convertidas a puntos PDF. */
  widthPt: number;
  heightPt: number;
}

/**
 * Renderiza una fórmula LaTeX a PNG usando KaTeX + html2canvas.
 * Devuelve null fuera del navegador (SSR / tests en Node), donde no hay DOM.
 */
async function renderFormulaImage(latex: string): Promise<FormulaImage | null> {
  if (typeof document === 'undefined') return null;

  const [{ default: katex }, { default: html2canvas }] = await Promise.all([
    import('katex'),
    import('html2canvas'),
  ]);

  const host = document.createElement('div');
  host.style.position = 'fixed';
  host.style.left = '-10000px';
  host.style.top = '0';
  // inline-block + padding generoso: el contenedor envuelve el alto real de la
  // fórmula (incluidos los límites del sumatorio/productoria, que bajan/suben de
  // la línea base) y deja margen para que html2canvas no recorte esos píxeles.
  host.style.display = 'inline-block';
  host.style.padding = '12px 14px 16px';
  host.style.lineHeight = 'normal';
  host.style.whiteSpace = 'nowrap';
  host.style.background = '#ffffff';
  host.style.fontSize = '18px';
  host.style.color = '#1e293b';
  host.innerHTML = katex.renderToString(latex, { displayMode: false, throwOnError: false });
  document.body.appendChild(host);

  try {
    if (document.fonts?.ready) await document.fonts.ready;
    const scale = 2;
    const canvas = await html2canvas(host, { backgroundColor: '#ffffff', scale });
    const pxToPt = (72 / 96) / scale; // px CSS → pt, compensando el scale del canvas
    return {
      dataUrl: canvas.toDataURL('image/png'),
      widthPt: canvas.width * pxToPt,
      heightPt: canvas.height * pxToPt,
    };
  } catch {
    // Si la rasterización falla en algún navegador, degradamos a texto.
    return null;
  } finally {
    document.body.removeChild(host);
  }
}

/**
 * Inserta una fórmula como imagen (escalada al ancho disponible). Si no hay DOM
 * (tests en Node), cae a texto plano para no romper la generación del documento.
 */
async function addFormula(doc: jsPDF, latex: string, y: number, maxWidth: number): Promise<number> {
  const img = await renderFormulaImage(latex);
  if (!img) {
    return formulaLineFallback(doc, latex, y);
  }
  let { widthPt, heightPt } = img;
  if (widthPt > maxWidth) {
    heightPt = (heightPt * maxWidth) / widthPt;
    widthPt = maxWidth;
  }
  y = ensureSpace(doc, y, heightPt + 6);
  doc.addImage(img.dataUrl, 'PNG', MARGIN_X, y, widthPt, heightPt);
  return y + heightPt + 8;
}

// ---------- gráficos nativos (primitivas jsPDF, sin DOM) ----------

/**
 * Gráfico de barras horizontales dibujado con rectángulos de jsPDF: no depende
 * del DOM ni de rasterizar la UI, así el PDF es reproducible también en tests.
 * `reference` dibuja una línea vertical punteada (p. ej. Nominal = 1).
 */
function drawBars(
  doc: jsPDF,
  title: string,
  data: Array<{ label: string; value: number; color: Rgb }>,
  startY: number,
  opts: { reference?: number } = {},
): number {
  const rowH = 11;
  const labelW = 40;
  const valueW = 34;
  const chartW = doc.internal.pageSize.getWidth() - 2 * MARGIN_X - labelW - valueW;
  const totalH = 14 + data.length * rowH + 6;
  let y = ensureSpace(doc, startY, totalH);

  doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(0);
  doc.text(title, MARGIN_X, y);
  y += 10;

  const maxValue = Math.max(...data.map((d) => d.value), opts.reference ?? 0) * 1.15;
  const chartTop = y;
  for (const d of data) {
    const barW = Math.max((d.value / maxValue) * chartW, 0.5);
    doc.setFont('courier', 'normal').setFontSize(7).setTextColor(60);
    doc.text(d.label, MARGIN_X, y + 6);
    doc.setFillColor(d.color[0], d.color[1], d.color[2]);
    doc.rect(MARGIN_X + labelW, y, barW, rowH - 3.5, 'F');
    doc.setTextColor(30);
    doc.text(d.value.toFixed(2), MARGIN_X + labelW + barW + 3, y + 6);
    y += rowH;
  }

  if (opts.reference !== undefined) {
    const x = MARGIN_X + labelW + (opts.reference / maxValue) * chartW;
    doc.setDrawColor(100);
    doc.setLineDashPattern([2, 2], 0);
    doc.line(x, chartTop - 2, x, y - 2);
    doc.setLineDashPattern([], 0);
  }

  return y + 8;
}

// ---------- helpers de maquetación ----------

function factorTable(
  doc: jsPDF,
  title: string,
  lines: ReadonlyArray<FactorLine<string>>,
  startY: number,
): number {
  doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(0);
  doc.text(title, MARGIN_X, startY);
  autoTable(doc, {
    startY: startY + 6,
    head: [['Driver', 'Descripción', 'Nivel', 'Valor']],
    body: lines.map((l) => [l.key, l.label, `${l.ratingLabel} (${l.rating})`, l.value.toFixed(2)]),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [51, 65, 85] },
    columnStyles: { 3: { halign: 'right' } },
    margin: { left: MARGIN_X, right: MARGIN_X },
  });
  return lastTableY(doc) + 14;
}

/** Fallback solo para entornos sin DOM (tests): la fórmula como texto monoespaciado. */
function formulaLineFallback(doc: jsPDF, text: string, y: number): number {
  doc.setFont('courier', 'normal').setFontSize(9).setTextColor(30);
  doc.text(text, MARGIN_X, y);
  return y + 16;
}

/** Añade página si no cabe `needed` puntos; devuelve la y (reiniciada si saltó). */
function ensureSpace(doc: jsPDF, y: number, needed: number): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (y + needed > pageHeight - PAGE_BOTTOM) {
    doc.addPage();
    return 48;
  }
  return y;
}

/** Lee la posición final de la última tabla generada por autoTable. */
function lastTableY(doc: jsPDF): number {
  return (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 0;
}

function formatDate(d: Date): string {
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleString('es', { dateStyle: 'long', timeStyle: 'short' });
}
