import { useCallback, useEffect, useRef, useState } from "react";

// Mensajes de aviso (éxito/error) para las páginas de administración.
// Devuelve el estado y ayudantes para fijarlos y limpiarlos. `ok(m, ms)` limpia
// el mensaje pasados `ms` milisegundos (opcional).
export default function useFlash() {
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const reset = useCallback(() => {
    clearTimeout(timer.current);
    setMsg("");
    setError("");
  }, []);

  const ok = useCallback((m, ms) => {
    clearTimeout(timer.current);
    setError("");
    setMsg(m);
    if (ms) timer.current = setTimeout(() => setMsg(""), ms);
  }, []);

  const fail = useCallback((e) => {
    clearTimeout(timer.current);
    setMsg("");
    setError(typeof e === "string" ? e : e?.message || String(e));
  }, []);

  return { msg, error, setMsg, setError, reset, ok, fail };
}
