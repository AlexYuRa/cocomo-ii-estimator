/**
 * Descarga un Blob como archivo desde el navegador. Aislado en un módulo para
 * que los constructores de reportes (CSV/XLSX) sean funciones puras testeables
 * en Node, sin tocar el DOM.
 */
export function downloadBlob(blob: Blob, fileName: string): void {
  if (typeof document === 'undefined') return; // entorno sin DOM (tests)
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
