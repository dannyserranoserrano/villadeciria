import { useState } from "react";
import { useAuth } from "@/lib/authContext";
import PasswordInput from "@/components/site/PasswordInput";

// Se muestra cuando el usuario llega desde un enlace de recuperación (Supabase
// emite PASSWORD_RECOVERY): pide la nueva contraseña.
export default function PasswordRecoveryGate() {
  const { recovering, recoveryError, completePasswordReset, signOut } = useAuth();
  const [pw, setPw] = useState({ a: "", b: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  if (!recovering && !recoveryError) return null;

  if (recoveryError) {
    return (
      <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-gray-900/80 p-4">
        <div className="card w-full max-w-sm space-y-3 p-6">
          <h2 className="text-lg">No se pudo abrir el enlace</h2>
          <p className="text-sm text-red-600">{recoveryError}</p>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Pide un nuevo enlace de recuperación (o que el propietario te lo reenvíe).
          </p>
          <button type="button" className="btn btn-outline" onClick={() => signOut()}>
            Cerrar
          </button>
        </div>
      </div>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (pw.a.length < 6) return setErr("La contraseña debe tener al menos 6 caracteres.");
    if (pw.a !== pw.b) return setErr("Las contraseñas no coinciden.");
    setBusy(true);
    try {
      await completePasswordReset(pw.a);
    } catch (e) {
      setErr(e.message || "No se pudo actualizar la contraseña.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-gray-900/80 p-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-3 p-6">
        <h2 className="text-lg">Nueva contraseña</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400">Escribe tu nueva contraseña para tu cuenta.</p>
        <div>
          <label className="label" htmlFor="npw">Nueva contraseña</label>
          <PasswordInput id="npw" name="npw" value={pw.a} onChange={(e) => setPw({ ...pw, a: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="npw2">Repetir</label>
          <PasswordInput id="npw2" name="npw2" value={pw.b} onChange={(e) => setPw({ ...pw, b: e.target.value })} />
        </div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <div className="flex gap-2">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Guardando…" : "Guardar contraseña"}
          </button>
          <button type="button" className="btn btn-outline" onClick={() => signOut()}>
            Salir
          </button>
        </div>
      </form>
    </div>
  );
}
