interface TooltipProps {
  text: string;
}

/**
 * Tooltip accesible y minimalista: un icono "?" que muestra una explicación
 * al pasar el cursor o al enfocar con teclado. Sin librerías externas.
 */
export function Tooltip({ text }: TooltipProps) {
  return (
    <span className="group relative ml-1 inline-flex align-middle">
      <button
        type="button"
        aria-label={text}
        className="flex h-4 w-4 items-center justify-center rounded-full border border-slate-300 text-[10px] font-bold text-slate-500 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-600"
      >
        ?
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute left-1/2 top-6 z-10 w-56 -translate-x-1/2 rounded-md bg-slate-800 px-3 py-2 text-xs leading-snug text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {text}
      </span>
    </span>
  );
}
