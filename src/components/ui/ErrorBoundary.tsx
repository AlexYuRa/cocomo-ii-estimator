import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * Barrera de errores de la app: si un componente lanza durante el render, se
 * muestra un mensaje de recuperación en lugar de una página en blanco.
 * Es un class component porque React solo expone componentDidCatch en clases.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Sin backend: el error se registra en consola para diagnóstico local.
    console.error('Error no controlado en la UI:', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
        <div className="flex max-w-md flex-col items-center gap-4 rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-500">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-lg font-semibold text-slate-800">Algo salió mal</h1>
            <p className="mt-1 text-sm text-slate-500">
              Ocurrió un error inesperado en la interfaz. Tus estimaciones guardadas en el
              historial no se pierden.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 rounded-md bg-brand-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-800 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Recargar la aplicación
          </button>
        </div>
      </div>
    );
  }
}
