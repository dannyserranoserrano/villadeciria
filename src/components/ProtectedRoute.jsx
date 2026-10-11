import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/lib/authContext";

/**
 * Ruta protegida. `admin` exige además rol de administrador.
 */
export default function ProtectedRoute({ admin = false, owner = false }) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-gray-400">Cargando…</div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const role = profile?.role ?? 0;
  if ((admin && role < 1) || (owner && role !== 2)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h2 className="mb-2 text-2xl">Acceso restringido</h2>
        <p className="text-gray-500 dark:text-gray-400">No tienes permisos suficientes para ver esta página.</p>
      </div>
    );
  }

  return <Outlet />;
}
