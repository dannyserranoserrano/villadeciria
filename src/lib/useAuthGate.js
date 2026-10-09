import { useNavigate } from "react-router-dom";
import { useAuth } from "./authContext";

/**
 * Devuelve una función `gate(action)` que ejecuta la acción solo si hay
 * sesión; si no, redirige a /login. Se usa para exigir login al abrir modales.
 */
export function useAuthGate() {
  const { user } = useAuth();
  const navigate = useNavigate();
  return (action) => {
    if (!user) {
      navigate("/login");
      return;
    }
    action();
  };
}
