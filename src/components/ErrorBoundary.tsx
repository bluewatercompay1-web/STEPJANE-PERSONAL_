import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let message = 'Ocurrió un problema inesperado al cargar la información.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed?.error?.toLowerCase().includes('permission')) {
        message =
          'No tienes permisos para acceder a este registro. Verifica haber iniciado sesión con una de las dos cuentas autorizadas.';
      } else if (parsed?.error?.toLowerCase().includes('quota')) {
        message =
          'Se alcanzó el límite diario de consultas de la base de datos. Intenta nuevamente mañana.';
      }
    } catch {
      if (error.message) {
        message = error.message;
      }
    }
    return { hasError: true, errorMessage: message };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center">
            <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-display font-semibold text-slate-900 mb-2">
              Algo no salió como esperábamos
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#111827] text-white text-sm font-medium hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Recargar página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
