import type { ReactNode } from 'react';

interface SectionCardProps {
  step?: number;
  title: string;
  description?: ReactNode;
  children: ReactNode;
}

/** Tarjeta de sección. `step` numera los pasos de la secuencia; es opcional. */
export function SectionCard({ step, title, description, children }: SectionCardProps) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <header className="mb-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-800">
          {step !== undefined && (
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-700 text-xs font-bold text-white">
              {step}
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
