# Guion de Sustentación — Estimador COCOMO II

> Documento de apoyo para la defensa oral. Orden sugerido: **pitch → modelo →
> arquitectura → demo → cierre**. Las preguntas frecuentes del jurado están al final.

---

## 1. Pitch (30 segundos)

> "Construí una aplicación web que estima el esfuerzo de desarrollo de software con
> el modelo **COCOMO II Post-Architecture**. No es una calculadora de un solo archivo:
> el motor matemático está **separado de la interfaz**, es **TypeScript puro**, está
> **cubierto por 60 pruebas** y **valida contra el ejemplo oficial del modelo**. Además
> muestra el **cálculo paso a paso** con notación matemática real, guarda historial,
> exporta a PDF, Excel y CSV, grafica los factores y estima tiempo y costo."

---

## 2. El modelo (qué implementé y qué NO)

**Solo COCOMO II Post-Architecture.** Aclaración importante para el jurado:

> Los modos "Orgánico / Semiacoplado / Embebido" **son de COCOMO 81, no de COCOMO II**.
> En COCOMO II no se elige modo: el comportamiento orgánico/embebido queda capturado
> por los 5 Factores de Escala. Por eso mi app no tiene un selector de "modo".

**Constantes (calibración COCOMO II.2000):** `A = 2.94`, `B = 0.91`, `C = 3.67`, `D = 0.28`.
Fijas, nunca varían por proyecto.

**Fórmulas:**

```
ΣSF  = Σ (5 Factores de Escala)
E    = B + 0.01 × ΣSF
EAF  = Π (17 Multiplicadores de Esfuerzo)
PM   = A × KSLOC^E × EAF                         (esfuerzo, personas-mes)

F    = D + 0.2 × (E − B)
TDEV = C × (PM_NS)^F × (SCED% / 100)             (tiempo, meses)
Costo = PM × costo mensual por desarrollador
```

**Dato clave a defender:** el usuario **nunca digita los valores numéricos** de los
factores; elige un nivel cualitativo (Muy Bajo…Extra Alto) y el sistema lo busca en la
tabla oficial. Y **no todos los drivers admiten los 6 niveles**: `TIME` y `STOR` solo
van de Nominal a Extra Alto, `CPLX` y `SITE` tienen los 6, etc. Cada `<select>` genera
sus opciones desde su propia tabla.

---

## 3. Arquitectura (el corazón de la defensa)

**Regla de dependencia hacia adentro:** el motor es el núcleo y no conoce a React.

```
┌─ UI (React) ──────────────────────────┐  components / pages / hooks
│  solo PINTA lo que el dominio calculó  │
├─ Adaptadores ─────────────────────────┤  schemas (Zod) · services · utils
├─ DOMINIO: cocomo-engine/ ─────────────┤  TS puro, testeable sin navegador
│  constants/ → tablas oficiales (datos) │
│  formulas.ts / schedule.ts → f. puras  │
│  estimate.ts → orquestador             │
└────────────────────────────────────────┘
```

**Tres principios concretos (con evidencia en el código):**

1. **Datos ≠ lógica.** Ningún número de COCOMO vive dentro de una función; todos están
   en `src/cocomo-engine/constants/`. Cambiar la calibración = editar un archivo.
2. **Funciones puras y pequeñas.** `calcularPM(ksloc, e, eaf)` siempre da lo mismo con
   las mismas entradas → trivial de probar y de explicar.
3. **La UI no calcula.** El motor devuelve un objeto `EstimateBreakdown` ya desglosado;
   el componente solo lo renderiza. *Si borro la carpeta `components/`, el motor y sus
   22 pruebas de dominio siguen pasando.*

**Reutilizable:** el mismo `cocomo-engine` podría usarse en un CLI o en un backend sin
reescribir una línea de matemática.

### Flujo de datos (de la entrada del usuario al resultado)

```mermaid
flowchart TD
    User([Usuario]):::ui -->|KSLOC + niveles SF/EM| Form[Formulario React]:::ui
    Form -->|valida entrada| Zod{{Zod schema}}:::adapter
    Zod -->|EstimateInput| Hook[useCocomoEstimate]:::adapter
    Hook -->|estimate&#40;&#41;| Engine[[cocomo-engine]]:::domain
    Engine -->|lee valores| Const[(constants/<br/>tablas oficiales)]:::domain
    Engine -->|EstimateBreakdown| Hook
    Hook --> Result[ResultPanel]:::ui
    Result --> Step[Paso a paso<br/>KaTeX]:::ui
    Result --> Sched[TDEV + Costo<br/>estimateSchedule]:::ui
    Result --> Charts[Gráficos<br/>Recharts]:::ui
    Hook --> Hist[(localStorage<br/>historial)]:::adapter
    Result -. exportar .-> PDF[[PDF · Excel · CSV<br/>jsPDF / ExcelJS]]:::adapter

    classDef domain fill:#1e293b,color:#fff,stroke:#0f172a;
    classDef adapter fill:#e2e8f0,color:#0f172a,stroke:#94a3b8;
    classDef ui fill:#f8fafc,color:#0f172a,stroke:#cbd5e1;
```

> Lee el diagrama de arriba hacia abajo: la entrada del usuario se **valida** (Zod),
> cruza el **único puente** (`useCocomoEstimate`) hacia el **dominio** (nodos oscuros),
> y vuelve como un `EstimateBreakdown` que la UI solo **pinta**. Las flechas nunca
> entran al dominio desde la UI sin pasar por el puente: esa es la regla de dependencia.

---

## 4. El caso de validación (criterio de aceptación)

Archivo: `src/cocomo-engine/__tests__/validation-case.test.ts`

| Entrada | Valor |
|---|---|
| 5 Factores de Escala en Muy Bajo | ΣSF = 31.62 |
| E = 0.91 + 0.01 × 31.62 | 1.2262 |
| KSLOC = 100, 17 EM en Nominal (EAF = 1) | — |
| **PM** | **≈ 833.2 personas-mes** |

> **Punto de honestidad (esto suma en la defensa):** el manual suele citar "≈ 832 PM",
> pero la matemática exacta del modelo da **833.2**. La diferencia es redondeo del manual
> (truncar E o el resultado intermedio). Mi test verifica el **valor real** del motor y
> que caiga en la banda 830–835. No "cuadré" el número para que diera 832: prefiero
> reportar el valor correcto y explicar la diferencia.

---

## 5. Decisiones técnicas defendibles

| Decisión | Por qué |
|---|---|
| **Vitest sobre el motor** | El núcleo se prueba en milisegundos sin levantar React. |
| **Selects dinámicos** (`allowedRatings`) | Imposible mostrar un nivel que la tabla del driver no admite. Sin `if` especiales por driver: el dato manda. |
| **`resolveValue` lanza excepción** | Si se pide un nivel inexistente, el dominio se defiende solo: ningún bug de UI produce un cálculo inválido. |
| **Persistencia con inyección de `Storage`** | El historial se prueba en Node con un storage en memoria, sin navegador. Clave versionada `…:v1`. |
| **PDF reconstruye desde el motor** | `exportRecordPdf` vuelve a llamar a `estimate()`; el PDF nunca puede contradecir la pantalla. |
| **`PM_NS = PM / EM_SCED`** | Implementación correcta de la ecuación de cronograma (el TDEV usa el esfuerzo SIN el multiplicador SCED). |
| **SCED% ≠ valor EM de SCED** | Son dos tablas distintas; mezclarlas es el error clásico. Están separadas y documentadas. |
| **Carga diferida** (jsPDF, ExcelJS, Recharts) | Librerías pesadas en chunks aparte (`import()` / `React.lazy`); el arranque no las paga. |
| **KaTeX para fórmulas** | Notación matemática real (Σ, ∏, exponentes), construida con utilidades puras y testeadas. |

---

## 6. Guion de demo (5–7 minutos)

1. **Arrancar:** `npm run dev` → abrir la app.
2. **Caso oficial:** nombre `Demo jurado`, KSLOC `100`, dejar los 17 EM en Nominal →
   cambiar los 5 Factores de Escala a **Muy Bajo** → **Calcular**.
   - Señalar: **PM ≈ 833**, E = 1.2262, ΣSF = 31.62. *"Este es el ejemplo de validación
     oficial; lo mismo que afirma mi test automatizado."*
   - Señalar las **4 tarjetas de métrica**, cada una con su color: esfuerzo (terracota),
     duración (teal), equipo (violeta), costo (azul).
3. **Selects dinámicos:** abrir el select de **TIME** → mostrar que solo tiene 4 niveles
   (Nominal→Extra Alto), y el de **CPLX** que tiene 6. *"Las opciones salen de la tabla
   oficial de cada driver, no son genéricas."*
4. **Paso a paso:** abrir "Cálculo paso a paso" → mostrar las fórmulas en **notación real**
   (Σ, ∏), la **sustitución con los números** del usuario y los gráficos integrados:
   distribución de SF, comparación de EM (rojo sube el esfuerzo, verde lo baja, línea
   Nominal = 1) y la **curva PM vs. tamaño** (*"con E > 1, duplicar el tamaño más que
   duplica el esfuerzo: deseconomía de escala"*).
5. **Tiempo y costo:** mostrar **TDEV ≈ 36.9 meses**, personal ≈ 22.6, e ingresar un costo
   mensual (ej. `5000`) → costo total en vivo (y la tarjeta azul se actualiza).
6. **Historial:** calcular una segunda variante (p. ej. KSLOC `50`) → aparece el
   **gráfico de comparación** PM/TDEV entre estimaciones; probar **Cargar** para
   repoblar el formulario y **recargar la página (F5)** para probar que persiste.
7. **Exportar:** desde el panel de resultado, **PDF** (fórmulas + gráficos + costo),
   **Excel** (4 hojas) y **CSV**.
8. **Cerrar con los tests:** en la terminal, `npm test` → **60 pruebas en verde**.

---

## 7. Preguntas probables del jurado (y respuestas)

**P: ¿Por qué no hay modo Orgánico/Embebido?**
R: Esos modos son de COCOMO 81. En COCOMO II ese efecto lo capturan los 5 Factores de
Escala a través del exponente E; no existe un selector de modo.

**P: ¿De dónde salen los valores de las tablas?**
R: De la calibración COCOMO II.2000 del *Model Definition Manual* (Boehm et al.). Están
aislados en `constants/`, no hardcodeados en funciones.

**P: ¿Por qué tu PM da 833 y no 832?**
R: 833.2 es el valor exacto del modelo. El "832" del manual es redondeo. Mi test verifica
el valor real dentro de una banda y documenta la diferencia; no ajusté nada para forzar 832.

**P: ¿Qué pasa si meto un KSLOC negativo o vacío?**
R: Zod lo rechaza antes de tocar el dominio, y además el motor valida `ksloc > 0`. Hay
doble defensa: en el adaptador (Zod) y en el núcleo.

**P: ¿Cómo garantizas que el cálculo es correcto?**
R: 60 pruebas unitarias, incluyendo el caso de aceptación oficial. El motor es de funciones
puras, así que cada fórmula se prueba de forma aislada.

**P: ¿Por qué separas el motor de la interfaz?**
R: Por la regla de dependencia (Clean Architecture). El motor no importa nada de React,
así se prueba sin navegador y se podría reutilizar en un CLI o un backend.

**P: ¿Dónde se guarda el historial? ¿Usaste base de datos?**
R: En `localStorage` del navegador. El proyecto es 100% cliente, sin backend; eso simplifica
el despliegue (Vercel) y es suficiente para el alcance.

**P: ¿El PDF es una captura de pantalla?**
R: No, es texto nativo generado con jsPDF (seleccionable). Y se reconstruye llamando al
motor, así que nunca contradice lo que se ve en pantalla.

**P: ¿Qué es PM_NS en el TDEV?**
R: El esfuerzo SIN el multiplicador SCED. Como el PM ya lo incluye, lo obtengo dividiendo
`PM / valor_SCED`. El SCED% (75–160) es otra tabla distinta que entra aparte en el tiempo.

---

## 8. Cómo correr (por si lo piden en vivo)

```bash
npm install        # dependencias
npm test           # 60 pruebas (motor, cronograma, persistencia, PDF, LaTeX, gráficos)
npm run typecheck  # tipado estricto, sin "any"
npm run dev        # servidor de desarrollo
npm run build      # build de producción
```

## 9. Cifras para cerrar

- **60 pruebas** automatizadas en verde.
- **22 selects** dinámicos (5 SF + 17 EM), cada uno con su rango oficial.
- Modelo COCOMO II **completo**: esfuerzo (PM), tiempo (TDEV), personal y costo.
- **0 valores** de tablas hardcodeados dentro de funciones.
- Tipado estricto, sin `any`.

---

## 10. Diapositiva-resumen (1 página para proyectar)

> Copia esta sección a una sola slide. Pensada para verse completa sin hacer scroll.

### 🧮 Estimador COCOMO II — Post-Architecture

**Qué hace:** estima esfuerzo (PM), tiempo (TDEV), personal y costo de un proyecto de
software a partir de KSLOC + 5 Factores de Escala + 17 Multiplicadores de Esfuerzo.

| Modelo | Arquitectura | Calidad |
|---|---|---|
| Solo Post-Architecture | Motor TS puro, sin React | **60 pruebas** en verde |
| A=2.94 · B=0.91 · C=3.67 · D=0.28 | UI solo *pinta* el resultado | Caso oficial validado |
| Niveles cualitativos → tabla | Regla de dependencia | Tipado estricto, sin `any` |

**Fórmulas:**

```
ΣSF = Σ SF      E = B + 0.01·ΣSF      EAF = Π EM      PM = A·KSLOC^E·EAF
F = D + 0.2·(E−B)      TDEV = C·(PM_NS)^F·(SCED%/100)      Costo = PM·costo_mensual
```

**Capas:**  `UI (React)`  →  `Adaptadores (Zod · hooks · services)`  →  `Dominio (cocomo-engine)`
— las flechas apuntan hacia adentro; el dominio no conoce a nadie.

**Funciones destacadas:** selects dinámicos por driver · cálculo paso a paso con
notación matemática real (KaTeX) · historial en localStorage · export a PDF · gráficos
(Recharts) · 100% cliente, sin backend.

**Caso de validación:** 5 SF en Muy Bajo + KSLOC 100 + EAF 1 → **PM ≈ 833 pers-mes**,
**TDEV ≈ 37 meses**. *(El "832" del manual es redondeo; el modelo da 833.2.)*

**Stack:** React · Vite · TypeScript · Tailwind · Zod · Vitest · KaTeX · Recharts · jsPDF.
