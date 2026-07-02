# Product

## Register

product

## Users

Estudiantes universitarios del curso de Tópicos en Ingeniería de Software (y el
docente/jurado que evalúa la sustentación). Contexto de uso: preparar y **defender**
un trabajo de estimación de software con COCOMO II — frente a una pantalla, a menudo
proyectando, explicando cómo se llegó a cada número. El trabajo a realizar (job to be
done): producir una estimación de esfuerzo, tiempo y costo **correcta y explicable**,
y poder justificar el método paso a paso ante un evaluador.

## Product Purpose

Aplicación web 100% cliente que implementa el modelo **COCOMO II Post-Architecture**.
A partir de KSLOC, 5 Factores de Escala y 17 Multiplicadores de Esfuerzo calcula el
esfuerzo (PM), el tiempo de desarrollo (TDEV), el personal promedio y el costo. No es
solo una calculadora: muestra el **cálculo paso a paso** con notación matemática real,
guarda historial, exporta a PDF y grafica los factores. El éxito se mide en dos ejes:
(1) resultados correctos, validados contra el caso oficial del modelo; (2) que la
herramienta **enseñe y permita defender** el método, no solo arroje un número.

## Brand Personality

Tres palabras: **precisa, didáctica, cercana**. Voz clara y explicativa, que enseña
sin condescender y que es **honesta** con los datos (por ejemplo, declara que el
resultado exacto del modelo es 833.2 PM y que el "832" de los manuales es redondeo,
en vez de forzar el número). La ejecución visual es sobria, de instrumento de
ingeniería: la calidez vive en el tono y la pedagogía, no en la decoración.

## Anti-references

- **Calculadora improvisada**: un único campo y un número suelto, sin estructura ni
  explicación. Es justo lo que el proyecto debe superar.
- **SaaS con gradientes y efectos**: gradientes, glassmorphism, sombras grandes y
  "wow visual" decorativo.
- **Dashboard sobrecargado**: exceso de widgets, colores y densidad compitiendo por
  la atención.
- **Sitio colorido/infantil**: paletas saturadas o lúdicas que restan seriedad
  académica.

## Design Principles

1. **Enseñar mientras calcula.** El valor diferencial es la transparencia: cada
   resultado se acompaña de la fórmula y de la sustitución con los números reales.
   El paso a paso no es un extra, es el producto.
2. **Exactitud verificable y honesta.** Todo número debe poder rastrearse hasta el
   modelo oficial; cuando hay una discrepancia (redondeos), se explica, no se oculta.
3. **El modelo oficial es la fuente de verdad.** Ningún valor se inventa; las tablas
   COCOMO II.2000 mandan, y cada driver expone solo sus niveles válidos.
4. **Claridad antes que espectáculo.** Legibilidad y jerarquía sobre adornos. Si un
   efecto no ayuda a entender la estimación, no va.

## Accessibility & Inclusion

Objetivo **WCAG 2.1 AA**: contraste de texto ≥ 4.5:1 (≥ 3:1 en texto grande),
incluido el texto sobre fondos `slate` tintados. Respetar `prefers-reduced-motion`
en cualquier animación que se agregue. Nota conocida a vigilar: los gráficos de
Multiplicadores de Esfuerzo codifican el efecto con color rojo/verde; hoy se apoya
también en una leyenda textual, pero si se intensifica el uso del color conviene
añadir un segundo canal (forma o etiqueta) para no depender solo del matiz.
