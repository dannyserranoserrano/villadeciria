import { useNavigate } from "react-router-dom";
import EventForm from "@/components/EventForm";
import { createEvent } from "@/lib/api";
import { useAuth } from "@/lib/authContext";
import BackButton from "@/components/layout/BackButton";

export default function NewEvent() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (form) => {
    const created = await createEvent({
      activityId: form.activity_id,
      name: form.name,
      description: form.description,
      price: form.price,
      dateActivity: form.date_activity,
      userId: user.id,
      icon: form.icon,
      paymentMethodId: form.payment_method_id,
      paymentLink: form.payment_link,
      paymentDetails: form.payment_details,
      signupDeadline: form.signup_deadline,
      contactEmail: user.email,
      signupEnabled: form.signup_enabled,
      capacity: form.capacity,
    });
    navigate(`/eventos/${created.id}`);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <BackButton fallback="/eventos" />
      <h1 className="mb-6 text-3xl">Nuevo evento</h1>
      <EventForm onSubmit={handleSubmit} submitLabel="Crear evento" />
    </div>
  );
}
