import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/lib/authContext";

/**
 * Ruta protegida. `admin` exige además rol de administrador.
 */
export default function ProtectedRoute({ admin = false }) {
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

  if (admin && profile?.role !== 1) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h2 className="mb-2 text-2xl">Acceso restringido</h2>
        <p className="text-gray-500">Necesitas permisos de administrador para ver esta página.</p>
      </div>
    );
  }

  return <Outlet />;
}
