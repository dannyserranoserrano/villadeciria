import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/lib/authContext";
import BackButton from "@/components/layout/BackButton";

const GROUPS = [
  {
    title: "Contenido",
    icon: "ri-layout-2-line",
    items: [
      { to: "/admin/portada", icon: "ri-layout-masonry-line", title: "Portada", text: "Cartel de fiestas, notas y carteles con IA" },
      { to: "/admin/encuestas", icon: "ri-questionnaire-line", title: "Gestión de encuestas", text: "Crear encuestas y ver los votos" },
      { to: "/admin/galeria", icon: "ri-image-line", title: "Galería", text: "Categorías, imágenes y vídeos", ownerOnly: true },
      { to: "/admin/multimedia", icon: "ri-folders-line", title: "Gestión de Archivos", text: "Fotos/vídeos de WhatsApp y subir imágenes", ownerOnly: true },
    ],
  },
  {
    title: "Comunidad",
    icon: "ri-megaphone-line",
    items: [
      { to: "/admin/comunidad", icon: "ri-mail-send-line", title: "Notificaciones", text: "Emails, WhatsApp y configuración de grupos", ownerOnly: true },
      { to: "/admin/redes", icon: "ri-calendar-schedule-line", title: "Publicaciones en Redes", text: "Planificar, redactar y publicar", ownerOnly: true },
      { to: "/admin/informe-redes", icon: "ri-bar-chart-2-line", title: "Informe de redes", text: "Métricas de Facebook e Instagram", ownerOnly: true },
    ],
  },
  {
    title: "Gestión de Usuarios y Eventos",
    icon: "ri-settings-3-line",
    items: [
      { to: "/admin/actividades", icon: "ri-calendar-event-line", title: "Tipos de Actividades", text: "Catálogo de tipos de actividades" },
      { to: "/admin/usuarios", icon: "ri-group-line", title: "Usuarios", text: "Gestionar usuarios y roles", ownerOnly: true },
      { to: "/admin/pagos", icon: "ri-bank-card-line", title: "Métodos de pago", text: "Bizum, transferencia, en mano", ownerOnly: true },
    ],
  },
  {
    title: "Automatización y sistema",
    icon: "ri-robot-2-line",
    items: [
      { to: "/admin/automatizaciones", icon: "ri-robot-2-line", title: "Automatizaciones", text: "Avisos y publicaciones automáticas", ownerOnly: true },
      { to: "/admin/estado", icon: "ri-pulse-line", title: "Estado del sistema", text: "Servicios, WhatsApp y tokens", ownerOnly: true },
      { to: "/matomo/", external: true, icon: "ri-line-chart-line", title: "Estadísticas", text: "Visitas de la web (Matomo)", ownerOnly: true },
    ],
  },
  {
    title: "Moderación",
    icon: "ri-shield-check-line",
    items: [
      { to: "/admin/reportes", icon: "ri-flag-line", title: "Reportes", text: "Imágenes reportadas", ownerOnly: true },
      { to: "/admin/mensajes", icon: "ri-chat-delete-line", title: "Mensajes del chat", text: "Borrar mensajes irrespetuosos", ownerOnly: true },
      { to: "/admin/preguntas", icon: "ri-question-answer-line", title: "Preguntas del asistente", text: "Qué le pide la gente al chat", ownerOnly: true },
    ],
  },
];

export default function AdminDashboard() {
  const { isOwner } = useAuth();
  const [q, setQ] = useState("");

  const groups = useMemo(() => {
    const query = q.trim().toLowerCase();
    return GROUPS.map((g) => ({
      ...g,
      items: g.items.filter(
        (i) => (!i.ownerOnly || isOwner) && (!query || `${i.title} ${i.text}`.toLowerCase().includes(query)),
      ),
    })).filter((g) => g.items.length);
  }, [q, isOwner]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <BackButton fallback="/" />
      <h1 className="mb-4 text-3xl">Panel de control</h1>

      <div className="relative mb-6">
        <i className="ri-search-line pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="search"
          className="input pl-9"
          placeholder="Buscar en el panel…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          data-testid="admin-search"
          aria-label="Buscar en el panel"
        />
      </div>

      {groups.map((g) => (
        <section key={g.title} className="mb-6">
          <h2 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            <i className={`${g.icon} text-base text-primary`} /> {g.title}
          </h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {g.items.map((i) => {
              const cls = "card flex items-center gap-3 p-3 transition-colors hover:border-primary";
              const inner = (
                <>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary-dark">
                    <i className={`${i.icon} text-lg`} />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-gray-800 dark:text-gray-100">
                      {i.title}
                      {i.external && <i className="ri-external-link-line ml-1 text-xs text-gray-400" />}
                    </span>
                    <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{i.text}</span>
                  </span>
                </>
              );
              return i.external || /^https?:/.test(i.to) ? (
                <a key={i.to} href={i.to} target="_blank" rel="noopener noreferrer" className={cls}>
                  {inner}
                </a>
              ) : (
                <Link key={i.to} to={i.to} className={cls}>
                  {inner}
                </Link>
              );
            })}
          </div>
        </section>
      ))}
      {groups.length === 0 && <p className="text-gray-400">Nada coincide con «{q}».</p>}
    </div>
  );
}
