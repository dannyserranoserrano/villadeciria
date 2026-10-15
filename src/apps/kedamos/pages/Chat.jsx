import CommunityChat from "@/components/site/CommunityChat";
import BackButton from "@/components/layout/BackButton";

export default function Chat() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <BackButton />
      <h1 className="text-3xl">Chat de la comunidad</h1>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        Espacio para vecinos y amigos de Ciria. Respeta a los demás. Los administradores pueden retirar los mensajes irrespetuosos.
      </p>
      <div className="mt-6">
        <CommunityChat heightClass="h-[60vh]" />
      </div>
    </div>
  );
}
