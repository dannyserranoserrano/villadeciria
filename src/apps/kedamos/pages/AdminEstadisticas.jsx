import BackButton from "@/components/layout/BackButton";

export default function AdminEstadisticas() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <BackButton fallback="/admin" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Estadísticas</h1>
        <a href="/matomo/" target="_blank" rel="noopener noreferrer" className="btn btn-outline">
          <i className="ri-external-link-line" /> Abrir Matomo
        </a>
      </div>
      <p className="mt-2 mb-4 text-gray-600 dark:text-gray-400">
        Visitas de la web (Matomo). Necesitas iniciar sesión en Matomo con tu cuenta de administrador.
      </p>
      <div className="card overflow-hidden p-0">
        <iframe title="Matomo" src="/matomo/" className="h-[70vh] w-full border-0" />
      </div>
    </div>
  );
}
