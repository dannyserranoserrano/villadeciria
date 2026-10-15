import { Link } from "react-router-dom";
import { useAuth } from "@/lib/authContext";
import BackButton from "@/components/layout/BackButton";

const ITEMS = [
  { to: "/admin/actividades", icon: "ri-calendar-event-line", title: "Actividades", text: "Catálogo de tipos de actividad" },
  { to: "/admin/pagos", icon: "ri-bank-card-line", title: "Métodos de pago", text: "Bizum, transferencia, en mano…" },
  { to: "/admin/usuarios", icon: "ri-group-line", title: "Usuarios", text: "Gestionar usuarios y roles", ownerOnly: true },
  { to: "/admin/galeria", icon: "ri-image-line", title: "Galería", text: "Categorías, imágenes y vídeos" },
  { to: "/admin/avisos", icon: "ri-mail-send-line", title: "Notificaciones", text: "Avisos, suscriptores y push" },
  { to: "/admin/redes", icon: "ri-calendar-schedule-line", title: "Calendario de redes", text: "Planificar y redactar publicaciones" },
  { to: "/admin/informe-redes", icon: "ri-bar-chart-2-line", title: "Informe de redes", text: "Métricas de Facebook e Instagram" },
  { to: "/admin/automatizaciones", icon: "ri-robot-2-line", title: "Automatizaciones", text: "Avisos y publicaciones automáticas" },
  { to: "/admin/carteles", icon: "ri-scan-2-line", title: "Carteles", text: "Analiza carteles y crea los eventos" },
  { to: "/admin/estado", icon: "ri-pulse-line", title: "Estado del sistema", text: "Servicios, WhatsApp, tokens y automatizaciones" },
  { to: "/admin/estadisticas", icon: "ri-line-chart-line", title: "Estadísticas", text: "Visitas de la web (Matomo)" },
  { to: "/admin/portada", icon: "ri-layout-masonry-line", title: "Portada", text: "Cartel de fiestas y notas/sugerencias" },
  { to: "/admin/comunidad", icon: "ri-whatsapp-line", title: "Comunidad y WhatsApp", text: "WhatsApp, grupos, fotos y vídeos" },
  { to: "/admin/reportes", icon: "ri-flag-line", title: "Reportes", text: "Imágenes reportadas por revisar" },
  { to: "/admin/preguntas", icon: "ri-question-answer-line", title: "Preguntas del asistente", text: "Qué le pide la gente al chat" },
];

export default function AdminDashboard() {
  const { isOwner } = useAuth();
  const items = ITEMS.filter((i) => !i.ownerOnly || isOwner);
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <BackButton fallback="/admin" />
      <h1 className="mb-6 text-3xl">Panel de control</h1>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((i) => (
          <Link key={i.to} to={i.to} className="activity-card card p-6">
            <i className={`${i.icon} text-3xl text-primary`} />
            <h2 className="mt-3 text-xl">{i.title}</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">{i.text}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
