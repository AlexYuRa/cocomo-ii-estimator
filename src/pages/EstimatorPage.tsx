import { zodResolver } from '@hookform/resolvers/zod';
import { Calculator, History, ListOrdered, RotateCcw, Sigma } from 'lucide-react';
import { useCallback, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { InlineMath } from 'react-katex';
import { EFFORT_MULTIPLIERS, SCALE_FACTORS } from '../cocomo-engine';
import { KslocInput } from '../components/form/KslocInput';
import { ProjectNameInput } from '../components/form/ProjectNameInput';
import { RatingSelect } from '../components/form/RatingSelect';
import { SectionCard } from '../components/form/SectionCard';
import { HistoryPanel } from '../components/result/HistoryPanel';
import { ResultPanel } from '../components/result/ResultPanel';
import { StepByStepBreakdown } from '../components/result/StepByStepBreakdown';
import { useCocomoEstimate } from '../hooks/useCocomoEstimate';
import { useEstimationHistory } from '../hooks/useEstimationHistory';
import type { EstimationRecord } from '../services/historyStorage';
import {
  defaultFormValues,
  estimatorSchema,
  type EstimatorFormInput,
  type EstimatorFormValues,
} from '../schemas/estimator.schema';

export function EstimatorPage() {
  // Tres genéricos: el formulario vive como Input (ksloc = texto del <input>)
  // y handleSubmit entrega Values (ksloc = number, ya validado). Sin casts.
  const methods = useForm<EstimatorFormInput, unknown, EstimatorFormValues>({
    resolver: zodResolver(estimatorSchema),
    defaultValues: defaultFormValues,
    mode: 'onSubmit',
  });

  const { breakdown, compute } = useCocomoEstimate();
  const history = useEstimationHistory();

  // Metadatos del cálculo: acompañan al resultado (historial, PDF, exportes)
  // pero NO afectan al modelo, por eso no viven en el motor.
  const [projectName, setProjectName] = useState('');
  const [moneda, setMoneda] = useState('S/');
  const [costoMensual, setCostoMensual] = useState('');

  const onSubmit = methods.handleSubmit((values) => {
    const result = compute(values);
    setProjectName(values.projectName);
    const costoNum = Number(costoMensual);
    history.save(result, {
      projectName: values.projectName,
      ...(Number.isFinite(costoNum) && costoNum > 0 ? { costoMensual: costoNum, moneda } : {}),
    });
  });

  /** Repuebla el formulario con un registro del historial y recalcula (sin duplicarlo). */
  const loadRecord = useCallback(
    (record: EstimationRecord) => {
      methods.reset({
        projectName: record.projectName ?? '',
        ksloc: String(record.ksloc),
        scaleFactors: record.scaleFactors,
        effortMultipliers: record.effortMultipliers,
      });
      setProjectName(record.projectName ?? '');
      if (record.costoMensual && record.costoMensual > 0) {
        setCostoMensual(String(record.costoMensual));
        setMoneda(record.moneda ?? 'S/');
      }
      compute({
        projectName: record.projectName ?? '',
        ksloc: record.ksloc,
        scaleFactors: record.scaleFactors,
        effortMultipliers: record.effortMultipliers,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [methods, compute],
  );

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-screen-2xl items-center gap-3 px-4 py-6">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-700 text-white">
            <Sigma className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Estimador COCOMO II</h1>
            <p className="flex flex-wrap items-center gap-x-2 text-sm text-slate-500">
              <span>Modelo Post-Architecture ·</span>
              <InlineMath math="PM = A \times Size^{E} \times EAF" />
              <span>·</span>
              <InlineMath math="A = 2.94,\ B = 0.91" />
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-screen-2xl px-4 py-8">
        {/* Escritorio (≥1024px): 2 columnas. Móvil: una sola columna, orden 1→2→3→4. */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
          {/* Columna izquierda — ingreso de datos */}
          <FormProvider {...methods}>
            <form onSubmit={onSubmit} className="space-y-6">
              <SectionCard step={1} title="Datos del proyecto">
                <div className="space-y-4">
                  <ProjectNameInput />
                  <KslocInput />
                </div>
              </SectionCard>

              <SectionCard
                step={2}
                title="Factores de Escala (5)"
                description={
                  <span className="inline-flex flex-wrap items-center gap-x-1">
                    Determinan el exponente <InlineMath math="E" />. Suma{' '}
                    <InlineMath math="\Sigma SF" />.
                  </span>
                }
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {SCALE_FACTORS.map((sf) => (
                    <RatingSelect key={sf.key} table={sf} name={`scaleFactors.${sf.key}`} />
                  ))}
                </div>
              </SectionCard>

              <SectionCard
                step={3}
                title="Multiplicadores de Esfuerzo (17)"
                description={
                  <span className="inline-flex flex-wrap items-center gap-x-1">
                    Su producto es el <InlineMath math="EAF" />. Cada driver muestra solo los
                    niveles válidos de su tabla.
                  </span>
                }
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {EFFORT_MULTIPLIERS.map((em) => (
                    <RatingSelect key={em.key} table={em} name={`effortMultipliers.${em.key}`} />
                  ))}
                </div>
              </SectionCard>

              <div className="flex gap-3">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-md bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-800 active:bg-brand-900 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2"
                >
                  <Calculator className="h-4 w-4" aria-hidden="true" />
                  Calcular esfuerzo
                </button>
                <button
                  type="button"
                  onClick={() => methods.reset(defaultFormValues)}
                  className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Reiniciar
                </button>
              </div>
            </form>
          </FormProvider>

          {/* Columna derecha — resumen del resultado (sticky en escritorio) */}
          <div className="lg:sticky lg:top-6">
            <SectionCard step={4} title="Resultado">
              <ResultPanel
                breakdown={breakdown}
                projectName={projectName}
                moneda={moneda}
                onMonedaChange={setMoneda}
                costoMensual={costoMensual}
                onCostoMensualChange={setCostoMensual}
              />
            </SectionCard>
          </div>
        </div>

        {/* A todo el ancho: el cálculo paso a paso (con sus gráficos) */}
        {breakdown && (
          <div className="mt-6">
            <SectionCard icon={ListOrdered} title="Cálculo paso a paso">
              <StepByStepBreakdown breakdown={breakdown} />
            </SectionCard>
          </div>
        )}

        {/* A todo el ancho: historial */}
        <div className="mt-6">
          <SectionCard icon={History} title="Historial de estimaciones">
            <HistoryPanel
              records={history.records}
              onLoad={loadRecord}
              onDelete={history.remove}
              onClear={history.clear}
            />
          </SectionCard>
        </div>
      </main>
    </div>
  );
}
