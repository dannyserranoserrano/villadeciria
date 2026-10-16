import { useState } from "react";
import { useAuth } from "@/lib/authContext";

// Pantalla de verificación en dos pasos (2FA/TOTP). Se muestra cuando el usuario
// tiene un factor verificado y la sesión está en aal1.
export default function MfaGate() {
  const { needsMfa, mfaChallengeAndVerify, signOut } = useAuth();
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  if (!needsMfa) return null;

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      await mfaChallengeAndVerify(code.trim());
    } catch (e) {
      setErr(e.message || "Código incorrecto");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-gray-900/80 p-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-3 p-6">
        <h2 className="text-lg">Verificación en dos pasos</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Introduce el código de tu aplicación de autenticación para continuar.
        </p>
        <input
          className="input"
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="Código de 6 dígitos"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          data-testid="mfa-code"
          autoFocus
        />
        {err && <p className="text-sm text-red-600">{err}</p>}
        <div className="flex gap-2">
          <button type="submit" className="btn btn-primary" disabled={busy || code.trim().length < 6}>
            {busy ? "Verificando…" : "Verificar"}
          </button>
          <button type="button" className="btn btn-outline" onClick={() => signOut()}>
            Salir
          </button>
        </div>
      </form>
    </div>
  );
}
