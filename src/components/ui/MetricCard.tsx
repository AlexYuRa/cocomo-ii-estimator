import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * Tono semántico de una métrica. Cada métrica principal del sistema tiene un
 * color propio y estable en TODA la app (tarjetas, gráficos, exportes):
 * esfuerzo = terracota (marca), duración = teal, equipo = violeta, costo = azul.
 * Mantener en línea con METRIC_COLORS de theme/colors.ts.
 */
export type MetricTone = 'effort' | 'duration' | 'team' | 'cost' | 'neutral';

interface ToneClasses {
  card: string;
  chip: string;
  value: string;
}

/* Clases estáticas completas: Tailwind JIT no detecta clases interpoladas. */
const TONES: Record<MetricTone, ToneClasses> = {
  effort: {
    card: 'border-brand-200 bg-brand-50',
    chip: 'bg-brand-100 text-brand-700',
    value: 'text-brand-800',
  },
  duration: {
    card: 'border-slate-200 bg-white',
    chip: 'bg-teal-50 text-teal-700',
    value: 'text-teal-800',
  },
  team: {
    card: 'border-slate-200 bg-white',
    chip: 'bg-violet-50 text-violet-700',
    value: 'text-violet-800',
  },
  cost: {
    card: 'border-slate-200 bg-white',
    chip: 'bg-blue-50 text-blue-700',
    value: 'text-blue-800',
  },
  neutral: {
    card: 'border-slate-200 bg-white',
    chip: 'bg-slate-100 text-slate-600',
    value: 'text-slate-800',
  },
};

interface MetricCardProps {
  label: ReactNode;
  value: string;
  unit?: string;
  /** Nota corta bajo el valor (p. ej. cómo habilitar la métrica). */
  hint?: string;
  icon?: LucideIcon;
  tone?: MetricTone;
  /** `sm` para métricas secundarias (E, ΣSF, EAF…): menos altura y valor menor. */
  size?: 'md' | 'sm';
}

/**
 * Tarjeta de métrica única para toda la app (resultado, cronograma, costo).
 * Jerarquía: icono+etiqueta arriba, valor grande en el color de la métrica,
 * unidad y nota en gris.
 */
export function MetricCard({
  label,
  value,
  unit,
  hint,
  icon: Icon,
  tone = 'neutral',
  size = 'md',
}: MetricCardProps) {
  const t = TONES[tone];
  const isSm = size === 'sm';

  return (
    <div className={`rounded-lg border ${t.card} ${isSm ? 'px-3 py-2' : 'px-4 py-3'}`}>
      <div className="flex items-center gap-2">
        {Icon && (
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${t.chip}`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
        <span className="flex items-center gap-1 text-xs uppercase tracking-wide text-slate-500">
          {label}
        </span>
      </div>
      <div
        className={`${isSm ? 'mt-1 text-lg' : 'mt-2 text-2xl'} font-mono font-semibold leading-none ${t.value}`}
      >
        {value}
        {unit && <span className="ml-1 text-sm font-normal text-slate-500">{unit}</span>}
      </div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
  );
}
