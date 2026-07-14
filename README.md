# Estimador COCOMO II — Post-Architecture

Aplicación web que estima el **esfuerzo de desarrollo de software** (en personas-mes)
usando el modelo **COCOMO II Post-Architecture** de Boehm et al. A partir del tamaño
(KSLOC), los 5 Factores de Escala y los 17 Multiplicadores de Esfuerzo, calcula el
esfuerzo y muestra el **cálculo paso a paso** con fines educativos.

> Solo implementa **Post-Architecture**. Los modos "Orgánico / Semiacoplado / Embebido"
> pertenecen a COCOMO 81 y **no** aplican a este modelo.

## Modelo y fórmulas

Constantes de calibración **COCOMO II.2000** (no varían por proyecto):

| Constante | Valor |
|-----------|-------|
| A | 2.94 |
| B | 0.91 |

```
ΣSF = suma de los 5 Factores de Escala (PREC, FLEX, RESL, TEAM, PMAT)
E   = B + 0.01 × ΣSF
EAF = producto de los 17 Multiplicadores de Esfuerzo
PM  = A × KSLOC^E × EAF
```

El usuario **nunca digita números** para los factores: elige un nivel cualitativo
(Muy Bajo … Extra Alto) y el sistema busca el valor en la tabla oficial. El rango de
niveles **no es uniforme**: cada driver expone solo los niveles que su tabla admite
(p. ej. `TIME` y `STOR` solo van de Nominal a Extra Alto). Las opciones de cada
`<select>` se generan dinámicamente desde su propia tabla.

## Arquitectura

Arquitectura por capas con **Regla de Dependencia** hacia adentro: el motor de
cálculo es el núcleo y no conoce a React.

```
src/
  cocomo-engine/            # DOMINIO — TypeScript puro, sin React. Testeable solo.
    types.ts                #   Rating, claves, RatingTable<K>, EstimateBreakdown
    constants/
      modelConstants.ts     #   A = 2.94, B = 0.91 (aislados)
      scaleFactors.ts       #   tabla oficial de los 5 SF
      effortMultipliers.ts  #   tabla oficial de los 17 EM (rango propio por driver)
    formulas.ts             #   funciones puras: calcularSumaSF/E/EAF/PM
    validators.ts           #   allowedRatings, resolveValue, isValidKsloc
    estimate.ts             #   orquestador → EstimateBreakdown
    index.ts                #   API pública del motor
    __tests__/              #   pruebas Vitest (incluye el caso de aceptación)
  schemas/                  # ADAPTADOR — validación Zod (tipos z.input / z.output)
  hooks/                    #   useCocomoEstimate y useEstimationHistory
  services/                 # E/S del navegador: historial (localStorage),
                            #   exportadores PDF / Excel / CSV, ExportMeta
  utils/                    #   latexFormulas (KaTeX) y chartData (datos de gráficos)
  theme/                    #   colores de marca y de métricas para SVG/canvas
  components/               # UI — form/, result/, charts/ y ui/ (solo pintan)
  pages/                    #   EstimatorPage
```

> La documentación completa de arquitectura, con diagramas Mermaid (capas,
> pipeline del cálculo, secuencias, modelo de dominio, estados de la UI, ADRs),
> está en [ARQUITECTURA.md](ARQUITECTURA.md).

Principios aplicados:

- **SRP / separación estricta:** ninguna fórmula vive en un componente; ningún número
  de las tablas COCOMO vive dentro de una función (siempre en `constants/`).
- **Funciones puras** en `formulas.ts` → triviales de testear.
- **Defensa del dominio:** `resolveValue` lanza error si se pide un nivel que la tabla
  del driver no contempla, así un bug de UI no puede producir un cálculo inválido.
- **Reutilizable:** `cocomo-engine` puede usarse tal cual en un CLI o un backend.

## Caso de validación (criterio de aceptación)

`src/cocomo-engine/__tests__/validation-case.test.ts` reproduce el ejemplo oficial:

| Entrada | Valor |
|---------|-------|
| 5 Factores de Escala | Muy Bajo (VL) → ΣSF = 31.62 |
| E | 0.91 + 0.01 × 31.62 = **1.2262** |
| KSLOC | 100 |
| 17 EM | Nominal → EAF = 1 |
| **PM** | **≈ 833.2 personas-mes** |

> Nota: la matemática exacta del modelo da **833.2 PM**. La cifra "≈ 832" que aparece
> en algunos manuales es el valor redondeado. El test verifica el valor real y que
> caiga en la banda esperada (830–835).

## Cómo ejecutar

```bash
npm install        # instalar dependencias
npm test           # correr las pruebas del motor (Vitest)
npm run typecheck  # verificar el tipado estricto
npm run dev        # servidor de desarrollo (Vite)
npm run build      # build de producción → dist/
```

## Ecuación de cronograma (TDEV) y costo

```
F    = D + 0.2 × (E − B)                 (C = 3.67, D = 0.28)
PM_NS = PM / EM_SCED                       (esfuerzo sin el multiplicador SCED)
TDEV = C × (PM_NS)^F × (SCED% / 100)       (SCED%: VL=75 L=85 N=100 H=130 VH=160)
Personal promedio = PM / TDEV
Costo = PM × costo mensual por desarrollador
```

## Stack

React + Vite + TypeScript · TailwindCSS · React Hook Form + Zod · Vitest ·
KaTeX (fórmulas) · Recharts (gráficos) · Lucide (iconos) · jsPDF + ExcelJS (export).
Despliegue objetivo: Vercel.
**Cliente puro: sin backend ni base de datos.** El historial vive en `localStorage`.

## Funcionalidades

- **Estimación completa**: PM, TDEV, personal promedio y costo, con **cálculo paso
  a paso** en notación matemática real (KaTeX).
- **Identidad visual por métrica**: esfuerzo (terracota), duración (teal),
  equipo (violeta) y costo (azul), consistente en tarjetas, gráficos y reportes.
- **Gráficos** (Recharts, carga diferida): distribución de los SF, los 17 EM por
  impacto (rojo aumenta / verde reduce / gris neutro), **curva PM vs. tamaño**
  (visualiza la deseconomía de escala del exponente E) y **comparación de
  estimaciones del historial** (PM y TDEV, ejes independientes).
- **Historial** en `localStorage`: nombre de proyecto, **recargar** una estimación
  al formulario, exportar cada registro y eliminación con confirmación en dos clics.
- **Exportación profesional**: **PDF** (tablas nativas, fórmulas KaTeX nítidas y
  gráficos de barras dibujados con primitivas jsPDF), **Excel** (4 hojas con
  formatos) y **CSV** (BOM UTF-8, separador `;` para Excel en español).
- **Robustez**: Error Boundary global, validación Zod en el borde y motor que
  rechaza niveles fuera de la tabla oficial de cada driver.

Las dependencias pesadas (jsPDF, ExcelJS, Recharts) se cargan de forma diferida
(`import()` dinámico / `React.lazy`) para no penalizar la carga inicial.
