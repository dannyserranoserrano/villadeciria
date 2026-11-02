import { SPAIN_TZ } from "@/lib/dates";

export function formatDate(value) {
  if (!value) return "Sin fecha";
  try {
    return new Date(value).toLocaleString("es-ES", {
      timeZone: SPAIN_TZ,
      dateStyle: "long",
      timeStyle: "short",
    });
  } catch {
    return String(value);
  }
}

export function formatPrice(value) {
  if (value === null || value === undefined || value === "") return "Sin definir";
  const n = Number(value);
  if (Number.isNaN(n)) return "Sin definir";
  if (n <= 0) return "Gratis";
  return n.toLocaleString("es-ES", { style: "currency", currency: "EUR" });
}
