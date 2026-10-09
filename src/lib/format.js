export function formatDate(value) {
  if (!value) return "Sin fecha";
  try {
    return new Date(value).toLocaleString("es-ES", {
      dateStyle: "long",
      timeStyle: "short",
    });
  } catch {
    return String(value);
  }
}

export function formatPrice(value) {
  const n = Number(value ?? 0);
  if (!n || n <= 0) return "Gratis";
  return n.toLocaleString("es-ES", { style: "currency", currency: "EUR" });
}
