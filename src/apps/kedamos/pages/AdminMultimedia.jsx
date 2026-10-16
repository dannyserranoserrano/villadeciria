import MediaInboxPanel from "@/components/admin/MediaInboxPanel";
import UploadImagePanel from "@/components/admin/UploadImagePanel";
import BackButton from "@/components/layout/BackButton";

export default function AdminMultimedia() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <BackButton fallback="/admin" />
      <h1 className="mb-2 text-3xl">Gestión de Archivos Multimedia</h1>
      <p className="mb-6 text-gray-600 dark:text-gray-400">
        Sube imágenes a la galería y revisa/publica las fotos y vídeos que envía la gente por WhatsApp.
      </p>

      <section className="card mb-6 p-6">
        <h2 className="mb-3 text-xl">Subir imágenes</h2>
        <UploadImagePanel />
      </section>

      <section className="card p-6">
        <h2 className="mb-3 text-xl">Fotos y vídeos del grupo</h2>
        <MediaInboxPanel />
      </section>
    </div>
  );
}
