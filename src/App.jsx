import { BrowserRouter, Route, Routes } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import ProtectedRoute from "@/components/ProtectedRoute";
import { AuthProvider } from "@/lib/authContext";

// Web
import WebHome from "@/apps/web/pages/WebHome";
import WebSection from "@/apps/web/pages/WebSection";

// Kedamos
import Login from "@/apps/kedamos/pages/Login";
import Register from "@/apps/kedamos/pages/Register";
import Events from "@/apps/kedamos/pages/Events";
import EventDetail from "@/apps/kedamos/pages/EventDetail";
import NewEvent from "@/apps/kedamos/pages/NewEvent";
import EditEvent from "@/apps/kedamos/pages/EditEvent";
import MyReserves from "@/apps/kedamos/pages/MyReserves";
import Profile from "@/apps/kedamos/pages/Profile";
import Activities from "@/apps/kedamos/pages/Activities";
import Users from "@/apps/kedamos/pages/Users";

function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-4xl">404</h1>
      <p className="mt-2 text-gray-500">Esta página no existe.</p>
      <a href="/" className="btn btn-primary mt-6">Volver al inicio</a>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<Layout />}>
            {/* Web */}
            <Route index element={<WebHome />} />
            <Route path="galeria" element={<WebSection title="Galería" description="Imágenes del pueblo (Cloudflare R2)." />} />
            <Route path="mapa" element={<WebSection title="Mapa" description="Puntos de interés y mapa interactivo." />} />
            <Route path="informacion" element={<WebSection title="Información" description="Historia, arquitectura y gastronomía." />} />
            <Route path="servicios" element={<WebSection title="Servicios" description="Salud, farmacias y otros servicios." />} />
            <Route path="actividades" element={<WebSection title="Actividades" description="Rutas y actividades del municipio." />} />
            <Route path="legal/:slug" element={<WebSection title="Información legal" description="Privacidad, términos y aviso legal." />} />

            {/* Auth */}
            <Route path="login" element={<Login />} />
            <Route path="registro" element={<Register />} />

            {/* Kedamos */}
            <Route path="eventos" element={<Events />} />
            <Route path="eventos/:eventId" element={<EventDetail />} />
            <Route element={<ProtectedRoute />}>
              <Route path="eventos/nuevo" element={<NewEvent />} />
              <Route path="eventos/:eventId/editar" element={<EditEvent />} />
              <Route path="mis-reservas" element={<MyReserves />} />
              <Route path="perfil" element={<Profile />} />
            </Route>
            <Route element={<ProtectedRoute admin />}>
              <Route path="admin/actividades" element={<Activities />} />
              <Route path="admin/usuarios" element={<Users />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
