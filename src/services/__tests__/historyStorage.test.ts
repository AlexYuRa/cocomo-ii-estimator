import { beforeEach, describe, expect, it } from 'vitest';
import {
  addRecord,
  buildRecord,
  clearHistory,
  deleteRecord,
  loadHistory,
  type EstimationRecord,
  type StorageLike,
} from '../historyStorage';
import { estimate } from '../../cocomo-engine';
import { EFFORT_MULTIPLIERS } from '../../cocomo-engine/constants/effortMultipliers';
import { SCALE_FACTORS } from '../../cocomo-engine/constants/scaleFactors';
import type {
  EffortMultiplierSelections,
  Rating,
  ScaleFactorSelections,
} from '../../cocomo-engine';

/** Storage en memoria que implementa la interfaz mínima (DI para los tests). */
function memoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

function allSF(r: Rating): ScaleFactorSelections {
  return Object.fromEntries(SCALE_FACTORS.map((sf) => [sf.key, r])) as ScaleFactorSelections;
}
function allEM(r: Rating): EffortMultiplierSelections {
  return Object.fromEntries(
    EFFORT_MULTIPLIERS.map((em) => [em.key, r]),
  ) as EffortMultiplierSelections;
}

const sampleBreakdown = estimate({
  ksloc: 100,
  scaleFactors: allSF('VL'),
  effortMultipliers: allEM('N'),
});

describe('historyStorage', () => {
  let storage: StorageLike;
  beforeEach(() => {
    storage = memoryStorage();
  });

  it('buildRecord reconstruye las selecciones y copia los resultados', () => {
    const record = buildRecord(sampleBreakdown, { id: 'r1', createdAt: '2026-06-28T00:00:00.000Z' });
    expect(record.id).toBe('r1');
    expect(record.ksloc).toBe(100);
    expect(record.scaleFactors.PREC).toBe('VL');
    expect(record.effortMultipliers.RELY).toBe('N');
    expect(record.PM).toBeCloseTo(833.2, 0);
    // 5 SF y 17 EM presentes
    expect(Object.keys(record.scaleFactors)).toHaveLength(5);
    expect(Object.keys(record.effortMultipliers)).toHaveLength(17);
  });

  it('addRecord inserta al inicio (más reciente primero)', () => {
    const a = buildRecord(sampleBreakdown, { id: 'a', createdAt: '2026-01-01T00:00:00.000Z' });
    const b = buildRecord(sampleBreakdown, { id: 'b', createdAt: '2026-02-01T00:00:00.000Z' });
    addRecord(a, storage);
    const list = addRecord(b, storage);
    expect(list.map((r) => r.id)).toEqual(['b', 'a']);
    expect(loadHistory(storage).map((r) => r.id)).toEqual(['b', 'a']);
  });

  it('deleteRecord elimina por id', () => {
    addRecord(buildRecord(sampleBreakdown, { id: 'a' }), storage);
    addRecord(buildRecord(sampleBreakdown, { id: 'b' }), storage);
    const list = deleteRecord('a', storage);
    expect(list.map((r) => r.id)).toEqual(['b']);
  });

  it('clearHistory vacía todo', () => {
    addRecord(buildRecord(sampleBreakdown, { id: 'a' }), storage);
    clearHistory(storage);
    expect(loadHistory(storage)).toEqual([]);
  });

  it('loadHistory tolera datos corruptos sin lanzar', () => {
    storage.setItem('cocomo-ii:history:v1', '{no es json válido');
    expect(loadHistory(storage)).toEqual([]);
  });

  it('sin storage disponible, las operaciones son no-ops seguras', () => {
    const record: EstimationRecord = buildRecord(sampleBreakdown, { id: 'x' });
    expect(loadHistory(null)).toEqual([]);
    expect(addRecord(record, null)).toEqual([record]); // devuelve la lista calculada aunque no persista
    expect(() => clearHistory(null)).not.toThrow();
  });
});
