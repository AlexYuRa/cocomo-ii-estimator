import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface ConfirmButtonProps {
  onConfirm: () => void;
  icon?: LucideIcon;
  /** Etiqueta en reposo. */
  children: ReactNode;
  /** Etiqueta al armar (segundo clic ejecuta). */
  confirmLabel?: string;
  className?: string;
  /** Clases extra cuando está armado (además de las base). */
  armedClassName?: string;
  'aria-label'?: string;
}

/**
 * Botón destructivo con confirmación en dos pasos, sin modal: el primer clic
 * "arma" el botón (cambia la etiqueta y el énfasis), el segundo ejecuta.
 * Se desarma solo a los 4 s o al perder el foco — un clic accidental nunca
 * borra datos.
 */
export function ConfirmButton({
  onConfirm,
  icon: Icon,
  children,
  confirmLabel = '¿Confirmar?',
  className = '',
  armedClassName = '',
  'aria-label': ariaLabel,
}: ConfirmButtonProps) {
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const disarm = () => {
    if (timer.current) clearTimeout(timer.current);
    setArmed(false);
  };

  const handleClick = () => {
    if (armed) {
      disarm();
      onConfirm();
      return;
    }
    setArmed(true);
    timer.current = setTimeout(() => setArmed(false), 4000);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      onBlur={disarm}
      aria-label={armed ? confirmLabel : ariaLabel}
      className={`${className} ${armed ? armedClassName : ''}`}
    >
      {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
      {armed ? confirmLabel : children}
    </button>
  );
}
