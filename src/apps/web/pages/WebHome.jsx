import { Link } from "react-router-dom";

export default function WebHome() {
  return (
    <div>
      <section className="bg-gradient-to-b from-primary/10 to-transparent">
        <div className="mx-auto max-w-5xl px-4 py-20 text-center">
          <h1 className="text-5xl">Villa de Ciria</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-gray-600">
            Descubre el pueblo: su historia, sus gentes, sus rutas, su gastronomía y sus
            fiestas. Y participa en las quedadas y eventos de la comunidad.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/eventos" className="btn btn-primary">Ver eventos (Kedamos)</Link>
            <Link to="/galeria" className="btn btn-outline">Galería</Link>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-5xl px-4 py-10">
        <div className="card p-6 text-sm text-gray-500">
          <p className="font-medium text-gray-700">Migración en curso</p>
          <p className="mt-2">
            Estamos unificando la web y Kedamos en un único proyecto. Aquí irán las secciones
            dinámicas (destacados, clima, mapa, información, servicios, actividades, galería de
            imágenes desde Cloudflare y vídeos desde YouTube).
          </p>
        </div>
      </section>
    </div>
  );
}
