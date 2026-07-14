import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { EstimatorPage } from '../EstimatorPage';

/**
 * Prueba de humo de la página completa: si algún panel recibe props
 * incompatibles o un import se rompe, este render falla. En el estado inicial
 * (sin cálculo ni historial) no se montan los gráficos lazy, por lo que el
 * render estático de servidor es seguro.
 */
describe('EstimatorPage (smoke)', () => {
  it('renderiza el formulario completo y el estado vacío del resultado', () => {
    const html = renderToStaticMarkup(<EstimatorPage />);
    expect(html).toContain('Estimador COCOMO II');
    expect(html).toContain('Datos del proyecto');
    expect(html).toContain('Factores de Escala (5)');
    expect(html).toContain('Multiplicadores de Esfuerzo (17)');
    expect(html).toContain('Calcular esfuerzo');
    expect(html).toContain('Historial de estimaciones');
    // Los 22 selects se generan desde las tablas canónicas.
    const selects = html.match(/<select/g) ?? [];
    expect(selects).toHaveLength(22);
  });
});
