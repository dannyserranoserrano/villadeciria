import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Dominio de cookie para SSO entre subdominios (p. ej. ".villadeciria.com").
// Si está definido, la sesión se guarda en cookie y se comparte entre
// villadeciria.com y kedamos.villadeciria.com. Si no, se usa localStorage.
const cookieDomain = import.meta.env.VITE_AUTH_COOKIE_DOMAIN || "";

export const isConfigured = Boolean(url && anonKey);

/**
 * Adaptador de almacenamiento en cookie para compartir la sesión entre
 * subdominios (SSO). Sólo se usa si VITE_AUTH_COOKIE_DOMAIN está definido.
 */
function createCookieStorage(domain) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const base = `; Path=/; Domain=${domain}; SameSite=Lax${secure}`;

  return {
    getItem(key) {
      const match = document.cookie.match(
        new RegExp("(?:^|; )" + key.replace(/([.$?*|{}()[\]\\/+^])/g, "\\$1") + "=([^;]*)"),
      );
      return match ? decodeURIComponent(match[1]) : null;
    },
    setItem(key, value) {
      document.cookie = `${key}=${encodeURIComponent(value)}${base}`;
    },
    removeItem(key) {
      document.cookie = `${key}=; Max-Age=0${base}`;
    },
  };
}

export const supabase = isConfigured
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        // Flujo implícito: los enlaces de correo (recuperación) traen los tokens
        // en el hash y funcionan aunque el enlace se abra en otro dispositivo.
        // Con PKCE, el enlace de recuperación fallaba (no había code_verifier).
        flowType: "implicit",
        ...(cookieDomain ? { storage: createCookieStorage(cookieDomain) } : {}),
      },
    })
  : null;
