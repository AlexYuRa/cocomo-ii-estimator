# Arquitectura del Sistema — Estimador COCOMO II

> Documentación técnica de la arquitectura del **Estimador COCOMO II Post-Architecture**.
> Todos los diagramas están escritos en [Mermaid](https://mermaid.js.org/) y reflejan el
> código real del repositorio (no un diseño aspiracional). El orden sigue el recomendado
> para un informe de desarrollo de software: del contexto general al detalle de ejecución.

## Índice

1. [Contexto del sistema](#1-contexto-del-sistema)
2. [Casos de uso](#2-casos-de-uso)
3. [Arquitectura general por capas](#3-arquitectura-general-por-capas)
4. [Arquitectura del proyecto (módulos y dependencias)](#4-arquitectura-del-proyecto-módulos-y-dependencias)
5. [Modelo de dominio](#5-modelo-de-dominio)
6. [Pipeline del cálculo COCOMO II](#6-pipeline-del-cálculo-cocomo-ii)
7. [Diagrama de secuencia del cálculo](#7-diagrama-de-secuencia-del-cálculo)
8. [Flujo de datos](#8-flujo-de-datos)
9. [Diseño lógico de la interfaz](#9-diseño-lógico-de-la-interfaz)
10. [Máquina de estados de la interfaz](#10-máquina-de-estados-de-la-interfaz)
11. [Ciclo de vida de una estimación](#11-ciclo-de-vida-de-una-estimación)
12. [Flujo de exportación](#12-flujo-de-exportación)
13. [Decisiones de arquitectura (ADR resumidas)](#13-decisiones-de-arquitectura-adr-resumidas)

---

## 1. Contexto del sistema

Aplicación **100 % cliente** (SPA): no existe backend ni base de datos remota. El único
almacenamiento es `localStorage` del navegador y los archivos exportados se generan
localmente. Esto simplifica el despliegue (hosting estático) y elimina dependencias de red.

```mermaid
flowchart TB
    subgraph actores["Actores"]
        estudiante(["Estudiante / Estimador<br/>(prepara la estimación)"])
        jurado(["Docente / Jurado<br/>(evalúa la sustentación)"])
    end

    subgraph navegador["Navegador web"]
        app["Estimador COCOMO II<br/>SPA · React + TypeScript<br/>(Vite, sin backend)"]
        storage[("localStorage<br/>historial de estimaciones")]
    end

    reportes["Reportes exportados<br/>(PDF / Excel / CSV)"]

    estudiante -- "Ingresa KSLOC, 5 SF y 17 EM" --> app
    app -- "PM, TDEV, personal, costo<br/>+ cálculo paso a paso" --> estudiante
    app <--> storage
    app -- "genera y descarga" --> reportes
    reportes -- "se presentan como evidencia" --> jurado
```

## 2. Casos de uso

El usuario principal es un estudiante que debe **producir y defender** una estimación de
esfuerzo. Los casos de uso derivan directamente de ese trabajo.

```mermaid
flowchart LR
    usuario(["Estudiante /<br/>Estimador"])

    subgraph sistema["Estimador COCOMO II"]
        uc1(["Estimar esfuerzo PM<br/>(KSLOC + 5 SF + 17 EM)"])
        uc2(["Ver cálculo paso a paso<br/>con notación matemática"])
        uc3(["Estimar cronograma TDEV<br/>y personal promedio"])
        uc4(["Estimar costo del proyecto"])
        uc5(["Analizar factores en gráficos"])
        uc6(["Consultar / recargar historial"])
        uc7(["Exportar reporte<br/>(PDF · Excel · CSV)"])
    end

    usuario --> uc1
    usuario --> uc6
    usuario --> uc7
    uc1 -.->|incluye| uc2
    uc1 -.->|incluye| uc3
    uc3 -.->|extiende| uc4
    uc2 -.->|incluye| uc5
    uc6 -.->|permite| uc7
```

## 3. Arquitectura general por capas

El sistema aplica una arquitectura por capas con **Regla de Dependencia hacia adentro**
(estilo Clean Architecture): las dependencias solo apuntan hacia el dominio. El motor
`cocomo-engine` es TypeScript puro — **no importa React ni ninguna librería** — y por eso
es testeable de forma aislada y reutilizable en un CLI o backend sin modificaciones.

```mermaid
flowchart TB
    subgraph presentacion["CAPA DE PRESENTACIÓN — React"]
        pages["pages/EstimatorPage<br/>composición de la página"]
        form["components/form<br/>KslocInput · RatingSelect · SectionCard · Tooltip"]
        result["components/result<br/>ResultPanel · StepByStepBreakdown ·<br/>ScheduleCostPanel · HistoryPanel"]
        charts["components/charts<br/>ScaleFactorsChart · EffortMultipliersChart"]
    end

    subgraph aplicacion["CAPA DE APLICACIÓN — puentes UI ↔ dominio"]
        hooks["hooks/<br/>useCocomoEstimate · useEstimationHistory"]
        schemas["schemas/estimator.schema<br/>validación Zod del formulario"]
        utils["utils/<br/>latexFormulas · chartData"]
    end

    subgraph servicios["CAPA DE SERVICIOS — E/S del navegador"]
        pdf["services/pdfExport<br/>jsPDF + KaTeX + html2canvas"]
        hist["services/historyStorage<br/>persistencia en localStorage"]
    end

    subgraph dominio["CAPA DE DOMINIO — cocomo-engine (TS puro, sin React)"]
        api["index.ts — API pública"]
        core["estimate · formulas · schedule · validators"]
        consts["constants/<br/>modelConstants (A, B) · scaleFactors ·<br/>effortMultipliers · schedule (C, D)"]
    end

    presentacion --> aplicacion
    presentacion --> servicios
    aplicacion --> dominio
    servicios --> dominio
    api --> core --> consts

    style dominio fill:#fdf3ec,stroke:#a15226,stroke-width:2px
```

**Regla de Dependencia:** `presentación → aplicación → dominio` y `servicios → dominio`.
El dominio no conoce a nadie; nadie del dominio importa hacia afuera.

## 4. Arquitectura del proyecto (módulos y dependencias)

Organización real de carpetas en `src/` y las dependencias de importación entre módulos.

```mermaid
flowchart LR
    subgraph src["src/"]
        main["main.tsx<br/>punto de entrada"]
        page["pages/<br/>EstimatorPage.tsx"]

        subgraph comp["components/"]
            cform["form/"]
            cresult["result/"]
            ccharts["charts/"]
        end

        hooks2["hooks/"]
        schemas2["schemas/"]
        services2["services/"]
        utils2["utils/"]
        theme["theme/colors.ts"]

        subgraph engine["cocomo-engine/  (núcleo)"]
            eidx["index.ts (API)"]
            etypes["types.ts"]
            eform["formulas.ts"]
            esched["schedule.ts"]
            evalid["validators.ts"]
            eest["estimate.ts"]
            econst["constants/"]
        end
    end

    main --> page
    page --> cform & cresult & hooks2 & schemas2
    cresult --> ccharts & services2 & utils2
    ccharts --> utils2 & theme
    cresult --> theme
    hooks2 --> services2
    hooks2 --> eidx
    schemas2 --> eidx
    services2 --> eidx
    utils2 --> eidx
    cform --> eidx
    cresult --> eidx

    eidx --> eest & eform & esched & evalid & econst & etypes
    eest --> eform & evalid & econst
    esched --> econst

    style engine fill:#fdf3ec,stroke:#a15226,stroke-width:2px
```

Puntos clave verificables en el código:

- **`cocomo-engine/index.ts` es la única puerta de entrada al motor**: todos los demás
  módulos importan de `../cocomo-engine`, nunca de sus archivos internos.
- **Ninguna fórmula vive en un componente** y **ningún número de tabla vive en una
  función**: las constantes de calibración están aisladas en `constants/`.
- Recharts y jsPDF se cargan con **`import()` dinámico** (code-splitting): no entran al
  bundle inicial.

## 5. Modelo de dominio

Tipos centrales del motor (`types.ts`, `schedule.ts`) y del servicio de historial.

```mermaid
classDiagram
    direction LR

    class Rating {
        <<enumeration>>
        VL  Muy Bajo
        L   Bajo
        N   Nominal
        H   Alto
        VH  Muy Alto
        XH  Extra Alto
    }

    class RatingTable~K~ {
        +key: K
        +label: string
        +tooltip: string
        +values: Record~Rating, number~ parcial
    }

    class EstimateInput {
        +ksloc: number
        +scaleFactors: Record~ScaleFactorKey, Rating~
        +effortMultipliers: Record~EffortMultiplierKey, Rating~
    }

    class FactorLine~K~ {
        +key: K
        +label: string
        +rating: Rating
        +ratingLabel: string
        +value: number
    }

    class EstimateBreakdown {
        +ksloc: number
        +A: number = 2.94
        +B: number = 0.91
        +scaleFactorLines: FactorLine[5]
        +sumaSF: number
        +E: number
        +effortMultiplierLines: FactorLine[17]
        +EAF: number
        +PM: number
    }

    class ScheduleBreakdown {
        +C: number = 3.67
        +D: number = 0.28
        +F: number
        +pmExcludingSced: number
        +scedPercent: number
        +TDEV: number
        +avgStaff: number
    }

    class EstimationRecord {
        <<persistencia>>
        +id: string
        +createdAt: string ISO-8601
        +ksloc: number
        +scaleFactors / effortMultipliers
        +sumaSF, E, EAF, PM
    }

    EstimateInput --> Rating : selecciona por driver
    RatingTable --> Rating : niveles admitidos
    EstimateInput ..> EstimateBreakdown : estimate()
    EstimateBreakdown *-- FactorLine : 5 SF + 17 EM
    EstimateBreakdown ..> ScheduleBreakdown : estimateSchedule()
    EstimateBreakdown ..> EstimationRecord : buildRecord()
```

Una decisión de diseño importante: `RatingTable.values` es **parcial a propósito** — cada
driver declara únicamente los niveles que su tabla oficial admite (p. ej. `TIME` y `STOR`
solo van de Nominal a Extra Alto). La UI genera las opciones de cada `<select>` leyendo
las claves reales de `values`, nunca asumiendo los 6 niveles.

## 6. Pipeline del cálculo COCOMO II

Desde el ingreso de datos hasta los resultados. Cada etapa corresponde a una función real
del motor.

```mermaid
flowchart TB
    inicio(["Usuario completa el formulario"])

    subgraph entrada["1 · ENTRADA Y VALIDACIÓN"]
        formulario["KSLOC (número) +<br/>5 SF y 17 EM (niveles cualitativos)"]
        zod{"Validación Zod<br/>estimatorSchema"}
        errores["Errores de formulario<br/>(mensajes en cada campo)"]
    end

    subgraph resolucion["2 · RESOLUCIÓN CONTRA TABLAS OFICIALES"]
        resolve["resolveValue(tabla, nivel)<br/>por cada uno de los 22 drivers"]
        defensa{{"¿Nivel admitido por<br/>la tabla del driver?"}}
        excepcion["Error de dominio<br/>(un bug de UI no puede<br/>producir un cálculo inválido)"]
    end

    subgraph esfuerzo["3 · CÁLCULO DE ESFUERZO"]
        sumasf["ΣSF = Σ SFᵢ (5 factores)"]
        expE["E = B + 0.01 × ΣSF<br/>B = 0.91"]
        eaf["EAF = ∏ EMᵢ (17 multiplicadores)"]
        pm["PM = A × KSLOC^E × EAF<br/>A = 2.94"]
    end

    subgraph cronograma["4 · CRONOGRAMA Y COSTO (derivados)"]
        pmns["PM_NS = PM / EM_SCED"]
        expF["F = D + 0.2 × (E − B)<br/>D = 0.28"]
        tdev["TDEV = C × PM_NS^F × SCED%/100<br/>C = 3.67"]
        staff["Personal promedio = PM / TDEV"]
        costo["Costo = PM × costo mensual"]
    end

    subgraph salida["5 · RESULTADOS"]
        breakdown["EstimateBreakdown<br/>(desglose completo)"]
        ui["Paneles + paso a paso<br/>+ gráficos (KaTeX/Recharts)"]
        persistencia["Historial<br/>(localStorage)"]
        export["Exportación<br/>PDF · Excel · CSV"]
    end

    inicio --> formulario --> zod
    zod -- inválido --> errores --> inicio
    zod -- válido --> resolve --> defensa
    defensa -- no --> excepcion
    defensa -- sí --> sumasf --> expE --> eaf --> pm
    pm --> pmns --> expF --> tdev --> staff
    pm --> costo
    pm --> breakdown
    tdev --> breakdown
    breakdown --> ui & persistencia & export
```

## 7. Diagrama de secuencia del cálculo

Interacción real entre archivos al presionar **“Calcular esfuerzo”**.

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuario
    participant P as EstimatorPage
    participant RHF as react-hook-form + Zod
    participant H as useCocomoEstimate
    participant M as cocomo-engine<br/>estimate()
    participant S as historyStorage
    participant R as ResultPanel /<br/>StepByStepBreakdown

    U->>P: click "Calcular esfuerzo"
    P->>RHF: handleSubmit(values)
    RHF->>RHF: estimatorSchema.parse()<br/>(coerción y validación de KSLOC)
    alt formulario inválido
        RHF-->>U: mensajes de error por campo
    else formulario válido
        RHF->>H: compute(values)
        H->>M: estimate({ksloc, scaleFactors, effortMultipliers})
        M->>M: resolveValue() × 22 drivers
        M->>M: calcularSumaSF → calcularE →<br/>calcularEAF → calcularPM
        M-->>H: EstimateBreakdown
        H-->>P: breakdown (estado React)
        P->>S: history.save(breakdown)
        S->>S: buildRecord() + addRecord()<br/>→ localStorage
        P->>R: render(breakdown)
        R->>M: estimateSchedule(breakdown)
        M-->>R: ScheduleBreakdown (TDEV, personal)
        R-->>U: métricas + paso a paso + gráficos
    end
```

## 8. Flujo de datos

Cómo viaja la información de ida (entrada → motor) y de vuelta (desglose → consumidores).
El `EstimateBreakdown` es el **único contrato** entre el motor y todos los consumidores:
la UI, el historial y los exportadores *solo pintan* ese objeto, nunca recalculan.

```mermaid
flowchart LR
    subgraph ida["ENTRADA"]
        u1["Formulario<br/>(texto + selects)"]
        z["Zod<br/>coerción + validación"]
        input["EstimateInput<br/>(datos tipados)"]
    end

    subgraph motor["MOTOR (dominio puro)"]
        tablas[("Tablas oficiales<br/>COCOMO II.2000")]
        est["estimate()"]
        sched["estimateSchedule()"]
    end

    subgraph vuelta["RESULTADOS"]
        bd["EstimateBreakdown"]
        sb["ScheduleBreakdown"]
    end

    subgraph consumidores["CONSUMIDORES (solo pintan)"]
        panel["ResultPanel / paso a paso"]
        graf["Gráficos Recharts<br/>(via utils/chartData)"]
        latex["Fórmulas KaTeX<br/>(via utils/latexFormulas)"]
        histo[("Historial<br/>localStorage")]
        files["PDF · Excel · CSV"]
    end

    u1 --> z --> input --> est
    tablas --> est
    est --> bd --> sched --> sb
    bd --> panel & graf & latex & histo & files
    sb --> panel & files
    histo -. "recargar estimación" .-> u1
```

## 9. Diseño lógico de la interfaz

Estructura de la pantalla única (`EstimatorPage`): zonas, contenido de cada una y las
interacciones que las conectan. En escritorio (≥1024 px) la zona principal es de dos
columnas con el resultado *sticky*; en móvil todo colapsa a una columna en el orden
1 → 2 → 3 → 4. Cada métrica principal tiene color e icono propios (esfuerzo =
terracota, duración = teal, equipo = violeta, costo = azul).

```mermaid
flowchart TB
    subgraph pantalla["EstimatorPage — pantalla única (sin router)"]
        direction TB

        header["ENCABEZADO<br/>Marca Σ · título · fórmula del modelo (KaTeX)"]

        subgraph principal["ZONA PRINCIPAL — 2 columnas en escritorio, 1 en móvil"]
            direction LR
            subgraph formulario["Columna izquierda — Formulario"]
                direction TB
                p1["Paso 1 · Datos del proyecto<br/>nombre (opcional) + KSLOC"]
                p2["Paso 2 · Factores de Escala<br/>5 selects dinámicos con tooltip"]
                p3["Paso 3 · Multiplicadores de Esfuerzo<br/>17 selects dinámicos con tooltip"]
                acciones["Acciones<br/>Calcular esfuerzo · Reiniciar"]
                p1 --> p2 --> p3 --> acciones
            end

            subgraph resultado["Columna derecha — Paso 4 · Resultado (sticky)"]
                direction TB
                tarjetas["4 tarjetas de métrica con color e icono<br/>PM · TDEV · Equipo · Costo"]
                intermedias["Métricas intermedias del modelo<br/>E · ΣSF · EAF · SCED%"]
                detalle["Cronograma y costo en detalle<br/>fórmulas F y TDEV + entrada de costo"]
                exportar["Exportar reporte<br/>PDF · Excel · CSV"]
                tarjetas --> intermedias --> detalle --> exportar
            end
        end

        subgraph pasoapaso["CÁLCULO PASO A PASO — ancho completo (visible tras calcular)"]
            direction TB
            fpasos["Fórmulas generales + sustitución numérica (KaTeX)"]
            gsf["Gráfico: distribución de los 5 SF"]
            gem["Gráfico: 17 EM por impacto (verde/rojo/gris)"]
            gcurva["Gráfico: curva PM vs. tamaño (punto del proyecto)"]
        end

        subgraph historial["HISTORIAL DE ESTIMACIONES — ancho completo"]
            direction TB
            gcomp["Gráfico de comparación PM/TDEV (con 2+ registros)"]
            lista["Lista de registros: nombre · fecha · PM<br/>acciones: Cargar · PDF · Eliminar (confirmación)"]
        end

        header --> principal --> pasoapaso --> historial
    end

    acciones -- "Calcular (válido)" --> tarjetas
    acciones -. "guarda registro" .-> lista
    lista -- "Cargar: repuebla los 23 campos<br/>y recalcula" --> p1

    style resultado fill:#fdf3ec,stroke:#a15226,stroke-width:2px
```

Reglas de visibilidad que definen el diseño:

- El **resultado** muestra un estado vacío (icono + instrucción) hasta el primer cálculo;
  el **paso a paso** solo existe tras un cálculo válido.
- La tarjeta de **costo** muestra "—" hasta que el usuario ingresa el costo mensual.
- El **gráfico de comparación** del historial aparece únicamente con 2 o más registros.
- Las acciones destructivas del historial usan **confirmación en dos clics** (sin modal).

## 10. Máquina de estados de la interfaz

Estados por los que pasa la página durante una sesión de uso.

```mermaid
stateDiagram-v2
    [*] --> Inicial : carga de la app<br/>(defaults en Nominal, historial leído)

    Inicial --> Validando : submit del formulario
    Validando --> ConErrores : Zod rechaza (KSLOC vacío/negativo)
    ConErrores --> Validando : corrige y reenvía
    Validando --> ConResultado : cálculo exitoso<br/>(breakdown en estado + guardado en historial)

    ConResultado --> Validando : recalcula con otros valores
    ConResultado --> Exportando : exportar (PDF/Excel/CSV)
    Exportando --> ConResultado : archivo descargado

    ConResultado --> Inicial : "Reiniciar" (reset del formulario)
    Inicial --> ConResultado : recargar estimación del historial

    note right of ConResultado
        Panel de resultado, paso a paso
        y gráficos visibles. El costo se
        recalcula en vivo al escribir el
        costo mensual (estado local).
    end note
```

## 11. Ciclo de vida de una estimación

Desde que se calcula hasta que se elimina, incluyendo la persistencia.

```mermaid
flowchart LR
    calc["Cálculo válido<br/>(estimate)"] --> rec["buildRecord()<br/>id UUID + fecha ISO"]
    rec --> ls[("localStorage<br/>clave versionada<br/>cocomo-ii:history:v1")]
    ls --> lista["HistoryPanel<br/>(más reciente primero)"]
    lista --> verpdf["Exportar registro<br/>(reconstruye el breakdown<br/>con estimate())"]
    lista --> recargar["Recargar al formulario<br/>(repuebla los 23 campos)"]
    lista --> borrar["Eliminar / Borrar todo<br/>(con confirmación)"]
    borrar --> ls
```

La clave de almacenamiento está **versionada** (`:v1`): si el formato del registro cambia,
se migra a `:v2` sin corromper datos antiguos. Ante datos corruptos o `localStorage`
inaccesible (modo privado), el servicio degrada a lista vacía en lugar de lanzar.

## 12. Flujo de exportación

La exportación es **asíncrona y con carga diferida**: las librerías pesadas (jsPDF,
html2canvas, ExcelJS) no entran al bundle inicial; se descargan la primera vez que el
usuario exporta.

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuario
    participant R as ResultPanel
    participant PDF as pdfExport (lazy)
    participant K as KaTeX + html2canvas
    participant XLS as excelExport (lazy)
    participant CSV as csvExport

    U->>R: click "Exportar"
    alt PDF
        R->>PDF: import() dinámico
        PDF->>PDF: encabezado + tablas nativas<br/>(jspdf-autotable, texto seleccionable)
        loop cada fórmula
            PDF->>K: renderToString(LaTeX) → rasterizar
            K-->>PDF: PNG nítido (escala 2×)
        end
        PDF-->>U: descarga .pdf
    else Excel
        R->>XLS: import() dinámico
        XLS->>XLS: hojas Resumen / SF / EM / Cronograma
        XLS-->>U: descarga .xlsx
    else CSV
        R->>CSV: generación nativa (sin librería)
        CSV-->>U: descarga .csv (BOM UTF-8)
    end
```

Las fórmulas del PDF se rasterizan porque las fuentes de jsPDF **no contienen** los
glifos matemáticos (Σ, ∏, superíndices); las tablas sí van como texto nativo para que el
documento sea seleccionable y ligero.

## 13. Decisiones de arquitectura (ADR resumidas)

| # | Decisión | Motivo | Consecuencia |
|---|----------|--------|--------------|
| 1 | Motor de dominio sin React (`cocomo-engine/`) | Testeabilidad y reutilización (CLI/backend) | 40+ pruebas unitarias puras; la UI no puede introducir errores de cálculo |
| 2 | Constantes de calibración aisladas en `constants/` | Ningún “número mágico” dentro de funciones | Cambiar la calibración no toca la lógica |
| 3 | Tablas con niveles **parciales** por driver | Fidelidad al modelo oficial (TIME/STOR no tienen VL/L) | Los selects se generan dinámicamente; `resolveValue` defiende el dominio |
| 4 | Validación en el borde con Zod + RHF | El motor recibe datos ya tipados y saneados | Un solo lugar de mensajes de error de entrada |
| 5 | `EstimateBreakdown` como contrato único | La UI/los exportadores solo pintan | Cero duplicación de fórmulas fuera del motor |
| 6 | Sin backend; `localStorage` versionado | La app es una herramienta educativa personal | Despliegue estático; datos 100 % locales |
| 7 | Code-splitting de Recharts / jsPDF / ExcelJS | Bundle inicial ligero | Los gráficos y exportadores cargan bajo demanda |
| 8 | SPA de una sola página (sin router) | Un único flujo de trabajo: estimar y defender | Menos complejidad; navegación por scroll |
