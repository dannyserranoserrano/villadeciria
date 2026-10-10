import { useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import ProtectedRoute from "@/components/ProtectedRoute";
import { AuthProvider } from "@/lib/authContext";

// Web
import WebHome from "@/apps/web/pages/WebHome";
import Galeria from "@/apps/web/pages/Galeria";
import Mapa from "@/apps/web/pages/Mapa";
import Informacion from "@/apps/web/pages/Informacion";
import Servicios from "@/apps/web/pages/Servicios";
import Actividades from "@/apps/web/pages/Actividades";
import Legal from "@/apps/web/pages/Legal";
import Comunidad from "@/apps/web/pages/Comunidad";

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
import Loteria from "@/apps/kedamos/pages/Loteria";
import AdminGallery from "@/apps/kedamos/pages/AdminGallery";
import AdminNotices from "@/apps/kedamos/pages/AdminNotices";
import AdminCommunity from "@/apps/kedamos/pages/AdminCommunity";
import AdminDashboard from "@/apps/kedamos/pages/AdminDashboard";
import AdminReports from "@/apps/kedamos/pages/AdminReports";
import AdminPayments from "@/apps/kedamos/pages/AdminPayments";

function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-4xl">404</h1>
      <p className="mt-2 text-gray-500">Esta página no existe.</p>
      <a href="/" className="btn btn-primary mt-6">Volver al inicio</a>
    </div>
  );
}

function ScrollToHash() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ScrollToHash />
        <Routes>
          <Route element={<Layout />}>
            {/* Web */}
            <Route index element={<WebHome />} />
            <Route path="galeria" element={<Galeria />} />
            <Route path="mapa" element={<Mapa />} />
            <Route path="informacion" element={<Informacion />} />
            <Route path="servicios" element={<Servicios />} />
            <Route path="actividades" element={<Actividades />} />
            <Route path="comunidad" element={<Comunidad />} />
            <Route path="legal/:slug" element={<Legal />} />

            {/* Auth */}
            <Route path="login" element={<Login />} />
            <Route path="registro" element={<Register />} />

            {/* Kedamos (requiere sesión) */}
            <Route element={<ProtectedRoute />}>
              <Route path="eventos" element={<Events />} />
              <Route path="eventos/nuevo" element={<NewEvent />} />
              <Route path="eventos/:eventId" element={<EventDetail />} />
              <Route path="eventos/:eventId/editar" element={<EditEvent />} />
              <Route path="mis-reservas" element={<MyReserves />} />
              <Route path="perfil" element={<Profile />} />
              <Route path="loteria" element={<Loteria />} />
            </Route>
            <Route element={<ProtectedRoute admin />}>
              <Route path="admin" element={<AdminDashboard />} />
              <Route path="admin/actividades" element={<Activities />} />
              <Route path="admin/galeria" element={<AdminGallery />} />
              <Route path="admin/avisos" element={<AdminNotices />} />
              <Route path="admin/comunidad" element={<AdminCommunity />} />
              <Route path="admin/reportes" element={<AdminReports />} />
              <Route path="admin/pagos" element={<AdminPayments />} />
            </Route>
            <Route element={<ProtectedRoute owner />}>
              <Route path="admin/usuarios" element={<Users />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
