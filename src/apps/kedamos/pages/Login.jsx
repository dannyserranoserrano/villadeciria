import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/authContext";
import PasswordInput from "@/components/site/PasswordInput";
import Turnstile, { turnstileEnabled } from "@/components/site/Turnstile";
import BackButton from "@/components/layout/BackButton";

const PROVIDERS = [
  { id: "google", label: "Google", icon: "ri-google-fill" },
  { id: "github", label: "GitHub", icon: "ri-github-fill" },
];

export default function Login() {
  const { user, signIn, signInWithOAuth, signInWithMagicLink, sendPasswordReset, isConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState("login"); // login | reset | magic
  const [captchaToken, setCaptchaToken] = useState(null);
  const [captchaNonce, setCaptchaNonce] = useState(0);

  useEffect(() => {
    if (user) navigate("/", { replace: true });
  }, [user, navigate]);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const reset = () => {
    setError("");
    setInfo("");
  };

  const handleOAuth = async (provider) => {
    reset();
    try {
      await signInWithOAuth(provider);
    } catch (err) {
      setError(err.message || "No se pudo iniciar sesión");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    reset();
    if (turnstileEnabled && !captchaToken) {
      setError("Completa la verificación de seguridad.");
      return;
    }
    setLoading(true);
    try {
      if (mode === "reset") {
        await sendPasswordReset(form.email, captchaToken);
        setInfo("Te hemos enviado un correo para restablecer la contraseña.");
        return;
      }
      if (mode === "magic") {
        await signInWithMagicLink(form.email, captchaToken);
        setInfo("Te hemos enviado un enlace de acceso a tu correo.");
        return;
      }
      await signIn(form.email, form.password, captchaToken);
      navigate(location.state?.from?.pathname || "/", { replace: true });
    } catch (err) {
      setError(err.message || "No se pudo iniciar sesión");
    } finally {
      setLoading(false);
      // El token de Turnstile es de un solo uso: se descarta y se pinta otro.
      setCaptchaToken(null);
      setCaptchaNonce((n) => n + 1);
    }
  };

  const title = mode === "login" ? "Entrar" : mode === "reset" ? "Recuperar contraseña" : "Acceso sin contraseña";

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <BackButton />
      <h1 className="mb-6 text-center text-3xl">{title}</h1>
      {!isConfigured && (
        <p className="mb-4 rounded-button bg-amber-50 p-3 text-sm text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
          Supabase no está configurado. Rellena <code>.env</code>.
        </p>
      )}

      {mode === "login" && (
        <>
          <div className="space-y-2">
            {PROVIDERS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleOAuth(p.id)}
                className="btn btn-outline w-full justify-center"
              >
                <i className={`${p.icon} text-lg`} /> Continuar con {p.label}
              </button>
            ))}
          </div>
          <div className="my-5 flex items-center gap-3 text-xs text-gray-400">
            <hr className="flex-1 border-gray-200" /> o con tu email <hr className="flex-1 border-gray-200" />
          </div>
        </>
      )}

      <form onSubmit={handleSubmit} className="card space-y-4 p-6">
        {mode !== "login" && (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {mode === "reset"
              ? "Escribe tu email y te enviaremos un enlace para restablecer la contraseña."
              : "Escribe tu email y te enviaremos un enlace para entrar sin contraseña."}
          </p>
        )}
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required className="input" value={form.email} onChange={onChange} />
        </div>
        {mode === "login" && (
          <div>
            <label className="label" htmlFor="password">Contraseña</label>
            <PasswordInput id="password" name="password" required value={form.password} onChange={onChange} />
          </div>
        )}
        {info && <p className="text-sm text-emerald-600">{info}</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Turnstile onVerify={setCaptchaToken} resetKey={captchaNonce} />
        <button type="submit" className="btn btn-primary w-full" disabled={loading}>
          {loading ? "Enviando…" : mode === "login" ? "Entrar" : "Enviar enlace"}
        </button>

        <div className="space-y-2 text-center text-sm">
          {mode === "login" ? (
            <>
              <button type="button" className="block w-full text-gray-500 hover:text-primary" onClick={() => { reset(); setMode("magic"); }}>
                Entrar sin contraseña (enlace por email)
              </button>
              <button type="button" className="block w-full text-gray-500 hover:text-primary" onClick={() => { reset(); setMode("reset"); }}>
                ¿Olvidaste tu contraseña?
              </button>
            </>
          ) : (
            <button type="button" className="block w-full text-primary hover:underline" onClick={() => { reset(); setMode("login"); }}>
              ← Volver a entrar
            </button>
          )}
        </div>

        {mode === "login" && (
          <p className="text-center text-sm text-gray-500 dark:text-gray-400">
            ¿No tienes cuenta?{" "}
            <Link to="/registro" className="text-primary hover:underline">Regístrate</Link>
          </p>
        )}
      </form>
    </div>
  );
}
