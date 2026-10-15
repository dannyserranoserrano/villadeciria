import { useEffect } from "react";

// Inyecta datos estructurados (schema.org Event) del evento actual para que
// Google pueda mostrar resultados enriquecidos.
export default function EventJsonLd({ event, image }) {
  useEffect(() => {
    if (!event?.name || !event?.date_activity) return;
    const data = {
      "@context": "https://schema.org",
      "@type": "Event",
      name: event.name,
      startDate: event.date_activity,
      description: event.description || undefined,
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: { "@type": "Place", name: "Ciria, Soria", address: "Ciria, Soria, España" },
      image: image || undefined,
      url: `https://www.villadeciria.com/eventos/${event.id}`,
      organizer: { "@type": "Organization", name: "Villa de Ciria", url: "https://www.villadeciria.com/" },
    };
    const el = document.createElement("script");
    el.type = "application/ld+json";
    el.id = "event-jsonld";
    el.text = JSON.stringify(data);
    document.head.appendChild(el);
    return () => el.remove();
  }, [event, image]);
  return null;
}
