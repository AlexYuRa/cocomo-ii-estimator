/**
 * Metadatos que acompañan a una exportación (PDF/Excel/CSV). No afectan al
 * cálculo del modelo; por eso viajan aparte del EstimateBreakdown.
 */
export interface ExportMeta {
  createdAt?: Date | string;
  projectName?: string;
  /** Costo mensual por desarrollador (> 0 para incluir la sección de costo). */
  costoMensual?: number;
  moneda?: string;
}

/** Fecha efectiva del reporte (ahora, si el meta no la trae o es inválida). */
export function resolveDate(meta: ExportMeta): Date {
  const d =
    typeof meta.createdAt === 'string' ? new Date(meta.createdAt) : meta.createdAt ?? new Date();
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

/** ¿El meta trae un costo utilizable? */
export function hasCosto(meta: ExportMeta): meta is ExportMeta & { costoMensual: number } {
  return typeof meta.costoMensual === 'number' && meta.costoMensual > 0;
}

/** Nombre de archivo: cocomo-ii-<proyecto?>-<fecha>.<ext> */
export function exportFileName(meta: ExportMeta, ext: string): string {
  const d = resolveDate(meta);
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
  const slug = (meta.projectName ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // sin tildes (marcas diacriticas combinantes)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 40);
  return `cocomo-ii-${slug ? `${slug}-` : ''}${stamp}.${ext}`;
}
