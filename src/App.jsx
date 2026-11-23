import { lazy, useEffect, useRef } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import BackButton from "@/components/layout/BackButton";
import ProtectedRoute from "@/components/ProtectedRoute";
import MfaGate from "@/components/site/MfaGate";
import PasswordRecoveryGate from "@/components/site/PasswordRecoveryGate";
import { AuthProvider } from "@/lib/authContext";

// Web (lazy: se cargan al navegar)
const WebHome = lazy(() => import("@/apps/web/pages/WebHome"));
const Comunidad = lazy(() => import("@/apps/web/pages/Comunidad"));
const Legal = lazy(() => import("@/apps/web/pages/Legal"));
const Vecinos = lazy(() => import("@/apps/web/pages/Vecinos"));
const Calendario = lazy(() => import("@/apps/web/pages/Calendario"));
const Ayuda = lazy(() => import("@/apps/web/pages/Ayuda"));
const HistoricalArchive = lazy(() => import("@/apps/web/pages/HistoricalArchive"));

// Kedamos
const Login = lazy(() => import("@/apps/kedamos/pages/Login"));
const Register = lazy(() => import("@/apps/kedamos/pages/Register"));
const Events = lazy(() => import("@/apps/kedamos/pages/Events"));
const EventDetail = lazy(() => import("@/apps/kedamos/pages/EventDetail"));
const NewEvent = lazy(() => import("@/apps/kedamos/pages/NewEvent"));
const EditEvent = lazy(() => import("@/apps/kedamos/pages/EditEvent"));
const MyReserves = lazy(() => import("@/apps/kedamos/pages/MyReserves"));
const MyLotteries = lazy(() => import("@/apps/kedamos/pages/MyLotteries"));
const Profile = lazy(() => import("@/apps/kedamos/pages/Profile"));
const Activities = lazy(() => import("@/apps/kedamos/pages/Activities"));
const Users = lazy(() => import("@/apps/kedamos/pages/Users"));
const Loteria = lazy(() => import("@/apps/kedamos/pages/Loteria"));
const Chat = lazy(() => import("@/apps/kedamos/pages/Chat"));
const AdminGallery = lazy(() => import("@/apps/kedamos/pages/AdminGallery"));
const AdminCommunity = lazy(() => import("@/apps/kedamos/pages/AdminCommunity"));
const AdminDashboard = lazy(() => import("@/apps/kedamos/pages/AdminDashboard"));
const AdminReports = lazy(() => import("@/apps/kedamos/pages/AdminReports"));
const AdminPayments = lazy(() => import("@/apps/kedamos/pages/AdminPayments"));
const AdminChatLogs = lazy(() => import("@/apps/kedamos/pages/AdminChatLogs"));
const AdminChatModeration = lazy(() => import("@/apps/kedamos/pages/AdminChatModeration"));
const AdminPolls = lazy(() => import("@/apps/kedamos/pages/AdminPolls"));
const AdminRedes = lazy(() => import("@/apps/kedamos/pages/AdminRedes"));
const AdminInforme = lazy(() => import("@/apps/kedamos/pages/AdminInforme"));
const AdminAutomatizaciones = lazy(() => import("@/apps/kedamos/pages/AdminAutomatizaciones"));
const AdminMultimedia = lazy(() => import("@/apps/kedamos/pages/AdminMultimedia"));
const AdminEstado = lazy(() => import("@/apps/kedamos/pages/AdminEstado"));
const AdminPortada = lazy(() => import("@/apps/kedamos/pages/AdminPortada"));

function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-4xl">404</h1>
      <p className="mt-2 text-gray-500 dark:text-gray-400">Esta página no existe.</p>
      <BackButton to="/" label="Volver al inicio" />
    </div>
  );
}

const PAGE_TITLES = {
  "/": "Inicio",
  "/eventos": "Eventos",
  "/calendario": "Calendario",
  "/comunidad": "Comunidad",
  "/vecinos": "Vecinos por el mundo",
  "/chat": "Chat de la comunidad",
  "/loteria": "Lotería",
  "/perfil": "Mi perfil",
  "/mis-reservas": "Mis reservas",
  "/ayuda": "Ayuda",
  "/login": "Entrar",
  "/registro": "Crear cuenta",
};

function titleFor(pathname) {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];
  if (pathname.startsWith("/eventos/")) return "Evento";
  if (pathname.startsWith("/legal/")) return "Legal";
  if (pathname.startsWith("/admin")) return "Panel";
  return "Villa de Ciria";
}

// Registra cada cambio de página en Matomo (SPA) y ajusta el título del documento.
function MatomoTracker() {
  const { pathname, search } = useLocation();
  const first = useRef(true);
  useEffect(() => {
    document.title = `${titleFor(pathname)} · Villa de Ciria`;
    // Canonical + og:url de la página actual (SPA).
    const url = `https://www.villadeciria.com${pathname}`;
    let link = document.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = url;
    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute("content", url);
    if (first.current) {
      first.current = false;
      return;
    }
    if (window._paq) {
      window._paq.push(["setCustomUrl", window.location.origin + pathname + search]);
      window._paq.push(["setDocumentTitle", document.title]);
      window._paq.push(["trackPageView"]);
    }
  }, [pathname, search]);
  return null;
}

function ScrollToHash() {
  const { pathname, hash, key } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    const id = hash.slice(1);
    let tries = 0;
    let timer;
    // La sección puede tardar en montarse (los datos cargan por efecto): si aún
    // no existe, se reintenta hasta ~6 s antes de rendirse.
    const tryScroll = () => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
        return;
      }
      if (tries++ < 60) timer = setTimeout(tryScroll, 100);
    };
    tryScroll();
    return () => clearTimeout(timer);
  }, [pathname, hash, key]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ScrollToHash />
        <MatomoTracker />
        <MfaGate />
        <PasswordRecoveryGate />
        <Routes>
          <Route element={<Layout />}>
            {/* Web */}
            <Route index element={<WebHome />} />
            <Route path="galeria" element={<Navigate to="/#galeria" replace />} />
            <Route path="mapa" element={<Navigate to="/#mapa" replace />} />
            <Route path="informacion" element={<Navigate to="/#informacion" replace />} />
            <Route path="servicios" element={<Navigate to="/#servicios" replace />} />
            <Route path="actividades" element={<Navigate to="/#actividades" replace />} />
            <Route path="comunidad" element={<Comunidad />} />
            <Route path="vecinos" element={<Vecinos />} />
            <Route path="calendario" element={<Calendario />} />
            <Route path="ayuda" element={<Ayuda />} />
            <Route path="historia" element={<HistoricalArchive />} />
            <Route path="legal/:slug" element={<Legal />} />

            {/* Kedamos público (solo lectura): ver eventos sin sesión */}
            <Route path="eventos" element={<Events />} />
            <Route path="eventos/:eventId" element={<EventDetail />} />

            {/* Auth */}
            <Route path="login" element={<Login />} />
            <Route path="registro" element={<Register />} />

            {/* Kedamos (requiere sesión) */}
            <Route element={<ProtectedRoute />}>
              <Route path="eventos/nuevo" element={<NewEvent />} />
              <Route path="eventos/:eventId/editar" element={<EditEvent />} />
              <Route path="mis-reservas" element={<MyReserves />} />
              <Route path="mis-loterias" element={<MyLotteries />} />
              <Route path="perfil" element={<Profile />} />
              <Route path="loteria" element={<Loteria />} />
              <Route path="chat" element={<Chat />} />
            </Route>
            <Route element={<ProtectedRoute admin />}>
              <Route path="admin" element={<AdminDashboard />} />
              <Route path="admin/portada" element={<AdminPortada />} />
              <Route path="admin/actividades" element={<Activities />} />
              <Route path="admin/encuestas" element={<AdminPolls />} />
            </Route>
            <Route element={<ProtectedRoute owner />}>
              <Route path="admin/galeria" element={<AdminGallery />} />
              <Route path="admin/multimedia" element={<AdminMultimedia />} />
              <Route path="admin/redes" element={<AdminRedes />} />
              <Route path="admin/informe-redes" element={<AdminInforme />} />
              <Route path="admin/automatizaciones" element={<AdminAutomatizaciones />} />
              <Route path="admin/estado" element={<AdminEstado />} />
              <Route path="admin/comunidad" element={<AdminCommunity />} />
              <Route path="admin/reportes" element={<AdminReports />} />
              <Route path="admin/pagos" element={<AdminPayments />} />
              <Route path="admin/preguntas" element={<AdminChatLogs />} />
              <Route path="admin/mensajes" element={<AdminChatModeration />} />
              <Route path="admin/usuarios" element={<Users />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
