export default function WebSection({ title, description }) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="text-4xl">{title}</h1>
      <p className="mt-3 max-w-2xl text-gray-600">{description}</p>
      <div className="card mt-8 p-6 text-sm text-gray-500">
        Sección en migración hacia componentes React (contenido dinámico desde Supabase e
        imágenes desde Cloudflare R2).
      </div>
    </div>
  );
}
