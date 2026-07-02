import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  estimate,
  estimateSchedule,
  type EstimateBreakdown,
  type FactorLine,
} from '../cocomo-engine';
import { GENERAL_FORMULAS, eLatex, fLatex, pmLatex, tdevLatex } from '../utils/latexFormulas';
import type { EstimationRecord } from './historyStorage';

const MARGIN_X = 40;
const PAGE_BOTTOM = 40;

/**
 * Genera y descarga un PDF. Las TABLAS van como texto nativo (seleccionable);
 * las FÓRMULAS se renderizan con KaTeX y se incrustan como imagen nítida, porque
 * jsPDF no soporta LaTeX y sus fuentes no tienen Σ/∏ ni superíndices.
 *
 * Es asíncrono porque la rasterización de KaTeX (html2canvas) lo es.
 */
export async function exportEstimatePdf(
  breakdown: EstimateBreakdown,
  createdAt: Date | string = new Date(),
): Promise<void> {
  const date = typeof createdAt === 'string' ? new Date(createdAt) : createdAt;
  const doc = await buildEstimateDoc(breakdown, date);
  doc.save(`cocomo-ii-estimacion-${fileStamp(date)}.pdf`);
}

/** Reconstruye el desglose desde un registro guardado y exporta su PDF. */
export async function exportRecordPdf(record: EstimationRecord): Promise<void> {
  const breakdown = estimate({
    ksloc: record.ksloc,
    scaleFactors: record.scaleFactors,
    effortMultipliers: record.effortMultipliers,
  });
  await exportEstimatePdf(breakdown, record.createdAt);
}

/**
 * Construye (sin descargar) el documento PDF. Separar el "armado" del "guardado"
 * permite testear la generación sin disparar la descarga del navegador.
 */
export async function buildEstimateDoc(
  breakdown: EstimateBreakdown,
  createdAt: Date | string = new Date(),
): Promise<jsPDF> {
  const date = typeof createdAt === 'string' ? new Date(createdAt) : createdAt;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const maxWidth = doc.internal.pageSize.getWidth() - 2 * MARGIN_X;
  const schedule = estimateSchedule(breakdown);
  let y = 48;

  // --- Encabezado ---
  doc.setFont('helvetica', 'bold').setFontSize(16);
  doc.text('Estimación COCOMO II — Post-Architecture', MARGIN_X, y);
  y += 18;
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(110);
  doc.text(`Fecha: ${formatDate(date)}`, MARGIN_X, y);
  doc.text('Modelo: Post-Architecture · A = 2.94 · B = 0.91', MARGIN_X, y + 13);
  doc.setTextColor(0);
  y += 34;

  // --- Tamaño ---
  doc.setFont('helvetica', 'bold').setFontSize(11);
  doc.text(`1. Tamaño:  KSLOC = ${breakdown.ksloc}`, MARGIN_X, y);
  y += 14;

  // --- Factores de Escala: tabla nativa + fórmulas (imagen) ---
  y = factorTable(doc, '2. Factores de Escala', breakdown.scaleFactorLines, y);
  y = await addFormula(doc, `${GENERAL_FORMULAS.sumaSF} = ${breakdown.sumaSF.toFixed(2)}`, y, maxWidth);
  y = await addFormula(doc, eLatex(breakdown), y, maxWidth);

  // --- Multiplicadores de Esfuerzo: tabla nativa + fórmula (imagen) ---
  y = factorTable(doc, '3. Multiplicadores de Esfuerzo', breakdown.effortMultiplierLines, y + 6);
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

  return doc;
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

function fileStamp(d: Date): string {
  const safe = Number.isNaN(d.getTime()) ? new Date() : d;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${safe.getFullYear()}${pad(safe.getMonth() + 1)}${pad(safe.getDate())}-${pad(safe.getHours())}${pad(safe.getMinutes())}`;
}
