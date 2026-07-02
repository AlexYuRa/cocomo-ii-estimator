import { useCallback, useState } from 'react';
import { estimate, type EstimateBreakdown } from '../cocomo-engine';
import type { EstimatorFormValues } from '../schemas/estimator.schema';

/**
 * Único puente entre la capa de UI y el motor.
 * Recibe los valores YA validados por Zod y delega el cálculo al dominio.
 * No contiene matemática: solo orquesta y guarda el resultado.
 */
export function useCocomoEstimate() {
  const [breakdown, setBreakdown] = useState<EstimateBreakdown | null>(null);

  const compute = useCallback((values: EstimatorFormValues): EstimateBreakdown => {
    const result = estimate({
      ksloc: values.ksloc,
      scaleFactors: values.scaleFactors,
      effortMultipliers: values.effortMultipliers,
    });
    setBreakdown(result);
    return result;
  }, []);

  const clear = useCallback(() => setBreakdown(null), []);

  return { breakdown, compute, clear };
}
