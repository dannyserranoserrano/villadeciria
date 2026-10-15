import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/authContext";
import PasswordInput from "@/components/site/PasswordInput";
import Turnstile, { turnstileEnabled } from "@/components/site/Turnstile";
import BackButton from "@/components/layout/BackButton";

const PROVIDERS = [
  { id: "google", label: "Google", icon: "ri-google-fill" },
  { id: "github", label: "GitHub", icon: "ri-github-fill" },
];

export default function Register() {
  const { user, signUp, signInWithOAuth, isConfigured } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", surname: "", city: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [captchaToken, setCaptchaToken] = useState(null);
  const [captchaNonce, setCaptchaNonce] = useState(0);

  useEffect(() => {
    if (user) navigate("/", { replace: true });
  }, [user, navigate]);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleOAuth = async (provider) => {
    setError("");
    try {
      await signInWithOAuth(provider);
    } catch (err) {
      setError(err.message || "No se pudo completar el registro");
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (turnstileEnabled && !captchaToken) {
      setError("Completa la verificación de seguridad.");
      return;
    }
    setLoading(true);
    try {
      const data = await signUp(form, captchaToken);
      // Si Supabase exige confirmar el correo, no habrá sesión todavía.
      if (data?.session) {
        navigate("/", { replace: true });
      } else {
        setDone(true);
      }
    } catch (err) {
      setError(err.message || "No se pudo completar el registro");
    } finally {
      setLoading(false);
      setCaptchaToken(null);
      setCaptchaNonce((n) => n + 1);
    }
  };

  if (done) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="mb-3 text-3xl">¡Casi listo!</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Te hemos enviado un correo para confirmar tu cuenta. Confírmalo y luego inicia sesión.
        </p>
        <Link to="/login" className="btn btn-primary mt-6">
          Ir a entrar
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <BackButton />
      <h1 className="mb-6 text-center text-3xl">Crear cuenta</h1>
      {!isConfigured && (
        <p className="mb-4 rounded-button bg-amber-50 p-3 text-sm text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
          Supabase no está configurado. Rellena <code>.env</code>.
        </p>
      )}
      <div className="space-y-2">
        {PROVIDERS.map((p) => (
          <button key={p.id} type="button" onClick={() => handleOAuth(p.id)} className="btn btn-outline w-full justify-center">
            <i className={`${p.icon} text-lg`} /> Registrarse con {p.label}
          </button>
        ))}
      </div>
      <div className="my-5 flex items-center gap-3 text-xs text-gray-400">
        <hr className="flex-1 border-gray-200" /> o con tu email <hr className="flex-1 border-gray-200" />
      </div>
      <form onSubmit={onSubmit} className="card space-y-4 p-6">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="name">Nombre</label>
            <input id="name" name="name" required className="input" value={form.name} onChange={onChange} />
          </div>
          <div>
            <label className="label" htmlFor="surname">Apellido</label>
            <input id="surname" name="surname" required className="input" value={form.surname} onChange={onChange} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="city">Ciudad</label>
          <input id="city" name="city" required className="input" value={form.city} onChange={onChange} />
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required className="input" value={form.email} onChange={onChange} />
        </div>
        <div>
          <label className="label" htmlFor="password">Contraseña</label>
          <PasswordInput id="password" name="password" minLength={6} required value={form.password} onChange={onChange} />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Turnstile onVerify={setCaptchaToken} resetKey={captchaNonce} />
        <button type="submit" className="btn btn-primary w-full" disabled={loading}>
          {loading ? "Creando…" : "Registrarme"}
        </button>
        <p className="text-center text-sm text-gray-500 dark:text-gray-400">
          ¿Ya tienes cuenta?{" "}
          <Link to="/login" className="text-primary hover:underline">
            Entra
          </Link>
        </p>
      </form>
    </div>
  );
}
