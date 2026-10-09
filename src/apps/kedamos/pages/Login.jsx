import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/authContext";

export default function Login() {
  const { user, signIn, sendPasswordReset, isConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetMsg, setResetMsg] = useState("");

  // Si ya hay sesión, no tiene sentido mostrar el login.
  useEffect(() => {
    if (user) navigate("/", { replace: true });
  }, [user, navigate]);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleReset = async (e) => {
    e.preventDefault();
    setError("");
    setResetMsg("");
    try {
      await sendPasswordReset(form.email);
      setResetMsg("Te hemos enviado un correo para restablecer la contraseña.");
    } catch (err) {
      setError(err.message);
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signIn(form.email, form.password);
      navigate(location.state?.from?.pathname || "/", { replace: true });
    } catch (err) {
      setError(err.message || "No se pudo iniciar sesión");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="mb-6 text-center text-3xl">Entrar</h1>
      {!isConfigured && (
        <p className="mb-4 rounded-button bg-amber-50 p-3 text-sm text-amber-700">
          Supabase no está configurado. Rellena <code>.env</code>.
        </p>
      )}
      {resetMode ? (
        <form onSubmit={handleReset} className="card space-y-4 p-6">
          <p className="text-sm text-gray-500">
            Escribe tu email y te enviaremos un enlace para restablecer la contraseña.
          </p>
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" name="email" type="email" required className="input"
              value={form.email} onChange={onChange} />
          </div>
          {resetMsg && <p className="text-sm text-emerald-600">{resetMsg}</p>}
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="submit" className="btn btn-primary w-full">Enviar enlace</button>
          <button type="button" className="w-full text-center text-sm text-primary hover:underline"
            onClick={() => { setResetMode(false); setResetMsg(""); setError(""); }}>
            ← Volver a entrar
          </button>
        </form>
      ) : (
        <form onSubmit={onSubmit} className="card space-y-4 p-6">
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" name="email" type="email" required className="input" value={form.email} onChange={onChange} />
          </div>
          <div>
            <label className="label" htmlFor="password">Contraseña</label>
            <input id="password" name="password" type="password" required className="input" value={form.password} onChange={onChange} />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="submit" className="btn btn-primary w-full" disabled={loading}>
            {loading ? "Entrando…" : "Entrar"}
          </button>
          <button type="button" className="w-full text-center text-sm text-gray-500 hover:text-primary"
            onClick={() => { setResetMode(true); setError(""); }}>
            ¿Olvidaste tu contraseña?
          </button>
          <p className="text-center text-sm text-gray-500">
            ¿No tienes cuenta?{" "}
            <Link to="/registro" className="text-primary hover:underline">
              Regístrate
            </Link>
          </p>
        </form>
      )}
    </div>
  );
}
