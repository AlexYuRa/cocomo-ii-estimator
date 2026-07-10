import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface SectionCardProps {
  step?: number;
  /** Icono de la sección; se muestra solo cuando NO hay número de paso. */
  icon?: LucideIcon;
  title: string;
  description?: ReactNode;
  children: ReactNode;
}

/** Tarjeta de sección. `step` numera los pasos de la secuencia; es opcional. */
export function SectionCard({ step, icon: Icon, title, description, children }: SectionCardProps) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <header className="mb-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-800">
          {step !== undefined && (
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-700 text-xs font-bold text-white">
              {step}
            </span>
          )}
          {step === undefined && Icon && (
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-100 text-slate-500">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
          )}
          {title}
        </h2>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </header>
      {children}
    </section>
  );
}
