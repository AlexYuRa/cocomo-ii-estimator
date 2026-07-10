import { useCallback, useState } from 'react';
import type { EstimateBreakdown } from '../cocomo-engine';
import {
  addRecord,
  buildRecord,
  clearHistory,
  deleteRecord,
  loadHistory,
  type EstimationRecord,
} from '../services/historyStorage';

/**
 * Estado de React sobre el historial persistido en localStorage.
 * El estado inicial se carga una sola vez (función lazy en useState).
 * Toda la persistencia vive en el servicio; aquí solo sincronizamos el estado.
 */
export function useEstimationHistory() {
  const [records, setRecords] = useState<EstimationRecord[]>(() => loadHistory());

  const save = useCallback(
    (
      breakdown: EstimateBreakdown,
      meta: { projectName?: string; costoMensual?: number; moneda?: string } = {},
    ) => {
      setRecords(addRecord(buildRecord(breakdown, meta)));
    },
    [],
  );

  const remove = useCallback((id: string) => {
    setRecords(deleteRecord(id));
  }, []);

  const clear = useCallback(() => {
    clearHistory();
    setRecords([]);
  }, []);

  return { records, save, remove, clear };
}
