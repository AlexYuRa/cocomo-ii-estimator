import type {
  EffortMultiplierSelections,
  EstimateBreakdown,
  ScaleFactorSelections,
} from '../cocomo-engine';

/** Un registro de estimación guardado en el historial. */
export interface EstimationRecord {
  readonly id: string;
  readonly createdAt: string; // ISO 8601
  /** Nombre del proyecto (opcional; los registros v1 antiguos no lo tienen). */
  readonly projectName?: string;
  readonly ksloc: number;
  readonly scaleFactors: ScaleFactorSelections;
  readonly effortMultipliers: EffortMultiplierSelections;
  readonly sumaSF: number;
  readonly E: number;
  readonly EAF: number;
  readonly PM: number;
  /** Costo mensual por desarrollador vigente al calcular (opcional). */
  readonly costoMensual?: number;
  readonly moneda?: string;
}

/** Clave versionada: si el formato cambia, se sube a v2 sin romper datos viejos. */
export const HISTORY_STORAGE_KEY = 'cocomo-ii:history:v1';

/** Subconjunto de la API de Storage que realmente usamos (facilita el mock en tests). */
export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/**
 * Devuelve localStorage si está disponible; si no (SSR, modo privado con acceso
 * denegado, o entorno de test Node), devuelve null y las operaciones se vuelven
 * no-ops seguras en lugar de lanzar excepción.
 */
function defaultStorage(): StorageLike | null {
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {
    /* acceso a localStorage denegado */
  }
  return null;
}

/** Lee y deserializa el historial. Ante datos corruptos, devuelve lista vacía. */
export function loadHistory(storage: StorageLike | null = defaultStorage()): EstimationRecord[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as EstimationRecord[]) : [];
  } catch {
    return [];
  }
}

function persist(records: EstimationRecord[], storage: StorageLike | null): void {
  if (!storage) return;
  try {
    storage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(records));
  } catch {
    /* cuota excedida o storage no disponible: se ignora silenciosamente */
  }
}

/** Inserta un registro al inicio (más reciente primero) y devuelve la lista nueva. */
export function addRecord(
  record: EstimationRecord,
  storage: StorageLike | null = defaultStorage(),
): EstimationRecord[] {
  const next = [record, ...loadHistory(storage)];
  persist(next, storage);
  return next;
}

/** Elimina un registro por id y devuelve la lista resultante. */
export function deleteRecord(
  id: string,
  storage: StorageLike | null = defaultStorage(),
): EstimationRecord[] {
  const next = loadHistory(storage).filter((r) => r.id !== id);
  persist(next, storage);
  return next;
}

/** Borra todo el historial. */
export function clearHistory(storage: StorageLike | null = defaultStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(HISTORY_STORAGE_KEY);
  } catch {
    /* no-op */
  }
}

/** Genera un id único (UUID si está disponible; fallback determinista si no). */
function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/**
 * Construye un EstimationRecord a partir del desglose del motor.
 * Función PURA: id y fecha se pueden inyectar (clave para tests deterministas).
 * Reconstruye las selecciones de SF/EM desde las líneas del breakdown.
 */
export function buildRecord(
  breakdown: EstimateBreakdown,
  meta: {
    id?: string;
    createdAt?: string;
    projectName?: string;
    costoMensual?: number;
    moneda?: string;
  } = {},
): EstimationRecord {
  const scaleFactors = Object.fromEntries(
    breakdown.scaleFactorLines.map((line) => [line.key, line.rating]),
  ) as ScaleFactorSelections;

  const effortMultipliers = Object.fromEntries(
    breakdown.effortMultiplierLines.map((line) => [line.key, line.rating]),
  ) as EffortMultiplierSelections;

  return {
    id: meta.id ?? generateId(),
    createdAt: meta.createdAt ?? new Date().toISOString(),
    ...(meta.projectName ? { projectName: meta.projectName } : {}),
    ksloc: breakdown.ksloc,
    scaleFactors,
    effortMultipliers,
    sumaSF: breakdown.sumaSF,
    E: breakdown.E,
    EAF: breakdown.EAF,
    PM: breakdown.PM,
    ...(meta.costoMensual && meta.costoMensual > 0
      ? { costoMensual: meta.costoMensual, moneda: meta.moneda }
      : {}),
  };
}
