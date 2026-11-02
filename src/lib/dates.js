// Utilidades de fecha/hora para la zona horaria de España (Europe/Madrid).
// Todas las fechas de eventos se almacenan en Supabase como timestamptz (UTC)
// y se muestran/interpretan siempre en horario de España.

export const SPAIN_TZ = "Europe/Madrid";

function partsOf(value, timeZone = SPAIN_TZ) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = fmt.formatToParts(d);
  const get = (type) => parts.find((p) => p.type === type)?.value ?? "";
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
    second: get("second"),
  };
}

// "YYYY-MM-DDTHH:mm" en horario de España a partir de un timestamp (UTC) o ISO.
export function toSpainDateTimeLocal(value) {
  if (!value) return "";
  // Si ya es una fecha/hora "naive" (sin zona), se asume que está en horario
  // de España y se devuelve tal cual.
  if (typeof value === "string" && !/[zZ]|[+-]\d{2}:?\d{2}$/.test(value.trim())) {
    return value.trim().slice(0, 16);
  }
  const p = partsOf(value);
  if (!p) return String(value).slice(0, 16);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

// Clave de día "YYYY-MM-DD" en horario de España.
export function spainDateKey(value) {
  if (!value) return "";
  const p = partsOf(value);
  if (!p) return String(value).slice(0, 10);
  return `${p.year}-${p.month}-${p.day}`;
}

// Partes numéricas de una fecha en horario de España.
export function spainParts(value) {
  const p = partsOf(value);
  if (!p) return null;
  return {
    year: Number(p.year),
    month: Number(p.month),
    day: Number(p.day),
    hour: Number(p.hour),
    minute: Number(p.minute),
    second: Number(p.second),
  };
}

// Offset (ms) de la zona horaria indicada para un instante dado.
// Se calcula a partir de los componentes (sin depender del parseo local, que
// falla en los cambios de horario de verano/invierno).
function tzOffsetMs(timeZone, instant) {
  const utcWall = Date.UTC(
    instant.getUTCFullYear(),
    instant.getUTCMonth(),
    instant.getUTCDate(),
    instant.getUTCHours(),
    instant.getUTCMinutes(),
    instant.getUTCSeconds(),
  );
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = fmt.formatToParts(instant);
  const get = (t) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const tzWall = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return tzWall - utcWall;
}

// Convierte "YYYY-MM-DDTHH:mm" interpretado como hora de España a ISO UTC.
export function fromSpainDateTimeLocal(value) {
  if (!value) return value;
  // Si ya incluye zona horaria, no se convierte.
  if (typeof value === "string" && /[zZ]|[+-]\d{2}:?\d{2}$/.test(value.trim())) {
    return value.trim();
  }
  const normalized = value.length === 16 ? `${value}:00` : value;
  const base = new Date(`${normalized}Z`); // se trata como UTC provisional
  if (Number.isNaN(base.getTime())) return value;
  let instant = base;
  for (let i = 0; i < 3; i++) {
    const off = tzOffsetMs(SPAIN_TZ, instant);
    instant = new Date(base.getTime() - off);
  }
  return instant.toISOString();
}

// Date "desplazada" cuyos métodos get* devuelven la hora de España (para mostrar).
export function spainShiftedDate(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(d.toLocaleString("en-US", { timeZone: SPAIN_TZ }));
}
