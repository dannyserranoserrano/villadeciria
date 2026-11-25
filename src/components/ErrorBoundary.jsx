import { Component } from "react";
import { freshReload } from "@/lib/chunkRecovery";

export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // eslint-disable-next-line no-console
    console.error("[app-boundary]", error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 dark:bg-gray-900">
        <div className="card w-full max-w-lg p-6 text-center">
          <i className="ri-refresh-line text-4xl text-primary" aria-hidden="true" />
          <h1 className="mt-3 text-2xl font-bold">La página no se ha podido cargar</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Es posible que la web se haya actualizado mientras la tenías abierta. Recarga para
            continuar.
          </p>
          <button type="button" onClick={() => freshReload(true)} className="btn btn-primary mt-4">
            <i className="ri-refresh-line" aria-hidden="true" /> Recargar
          </button>
          <a href="/" className="mt-3 block text-sm text-primary hover:underline">
            Volver al inicio
          </a>
        </div>
      </div>
    );
  }
}
