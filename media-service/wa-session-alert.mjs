// Decide cuándo avisar de un cambio en la sesión de OpenWA.
// Función pura para poder probarla sin red ni systemd.
export function evaluateWaSession(prev = {}, { status, now = Date.now(), reminderHours = 12 } = {}) {
  const ok = status === "READY";
  const next = { ...prev, status, ok };

  if (ok) {
    return prev.ok === false ? { next, action: "up" } : { next, action: null };
  }

  const changed = prev.ok !== false || prev.status !== status;
  const due = !prev.lastAlert || now - Number(prev.lastAlert) >= reminderHours * 3600000;
  if (changed || due) {
    next.lastAlert = now;
    return { next, action: "down" };
  }
  return { next, action: null };
}
