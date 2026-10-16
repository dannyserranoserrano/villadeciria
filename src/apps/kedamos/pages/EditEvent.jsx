import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import EventForm from "@/components/EventForm";
import { getEvent, updateEvent } from "@/lib/api";
import BackButton from "@/components/layout/BackButton";

export default function EditEvent() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getEvent(eventId)
      .then(setEvent)
      .catch((e) => setError(e.message));
  }, [eventId]);

  const handleSubmit = async (form) => {
    await updateEvent(eventId, {
      activity_id: form.activity_id,
      name: form.name,
      description: form.description,
      price: form.price,
      date_activity: form.date_activity,
      icon: form.icon,
      payment_method_id: form.payment_method_id,
      payment_link: form.payment_link,
      payment_details: form.payment_details,
      signup_deadline: form.signup_deadline,
      signup_enabled: form.signup_enabled,
      capacity: form.capacity,
    });
    navigate(`/eventos/${eventId}`);
  };

  if (error) return <p className="mx-auto max-w-2xl px-4 py-16 text-red-600">{error}</p>;
  if (!event) return <p className="mx-auto max-w-2xl px-4 py-16 text-gray-400">Cargando…</p>;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <BackButton fallback="/eventos" />
      <h1 className="mb-6 text-3xl">Modificar evento</h1>
      <EventForm
        initial={{
          activity_id: event.activity_id ?? "",
          name: event.name ?? "",
          description: event.description ?? "",
          price: event.price ?? "",
          date_activity: event.date_activity ?? "",
          icon: event.icon ?? "",
          payment_method_id: event.payment_method_id ?? "",
          payment_link: event.payment_link ?? "",
          payment_details: event.payment_details ?? "",
          signup_deadline: event.signup_deadline ?? "",
          signup_enabled: event.signup_enabled !== false,
          capacity: event.capacity ?? "",
        }}
        onSubmit={handleSubmit}
        submitLabel="Guardar cambios"
      />
    </div>
  );
}
