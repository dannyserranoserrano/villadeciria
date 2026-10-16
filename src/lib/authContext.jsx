import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { supabase, isConfigured } from "./supabase";

const AuthCtx = createContext({
  user: null,
  profile: null,
  loading: true,
  isConfigured: false,
  isAdmin: false,
  isOwner: false,
  signIn: async () => {},
  signUp: async () => {},
  signInWithOAuth: async () => {},
  signInWithMagicLink: async () => {},
  signOut: async () => {},
  updatePassword: async () => {},
  sendPasswordReset: async () => {},
  refreshProfile: async () => {},
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [aal, setAal] = useState({ current: null, next: null, methods: [] });
  const [recovering, setRecovering] = useState(false);
  const [recoveryError, setRecoveryError] = useState("");

  const loadProfile = useCallback(async (currentUser) => {
    if (!supabase || !currentUser) {
      setProfile(null);
      return;
    }
    const { data, error } = await supabase
      .from("profiles")
      .select("id, name, surname, city, role")
      .eq("id", currentUser.id)
      .maybeSingle();
    if (error) {
      console.error("Error cargando el perfil:", error.message);
      setProfile(null);
      return;
    }
    setProfile(data ?? null);
  }, []);

  // Nivel de garantía (para 2FA): si `next` es aal2 y `current` aal1, hay que
  // verificar el código del autenticador antes de dar acceso.
  const refreshAal = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    setAal({
      current: data?.currentLevel ?? null,
      next: data?.nextLevel ?? null,
      methods: data?.currentAuthenticationMethods ?? [],
    });
  }, []);

  useEffect(() => {
    if (!isConfigured || !supabase) {
      setLoading(false);
      return;
    }
    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setUser(data.session?.user ?? null);
        loadProfile(data.session?.user ?? null);
        refreshAal();
      })
      .finally(() => mounted && setLoading(false));

    // Enlace de recuperación con token_hash (correo que envía el propietario).
    const params = new URLSearchParams(window.location.search);
    const tokenHash = params.get("token_hash");
    const type = params.get("type");
    if (tokenHash && (!type || type === "recovery")) {
      supabase.auth
        .verifyOtp({ token_hash: tokenHash, type: "recovery" })
        .then(({ error }) => {
          if (error) setRecoveryError(error.message || "El enlace no es válido o ha caducado.");
          else setRecovering(true);
          window.history.replaceState({}, "", window.location.pathname);
        });
    }

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      loadProfile(session?.user ?? null);
      refreshAal();
      // Enlace de recuperación de contraseña: se pide la nueva al usuario.
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
    });

    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, [loadProfile, refreshAal]);

  const signIn = useCallback(async (email, password, captchaToken) => {
    if (!supabase) throw new Error("Supabase no configurado");
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
      ...(captchaToken ? { options: { captchaToken } } : {}),
    });
    if (error) throw error;
  }, []);

  const signUp = useCallback(async ({ email, password, name, surname, city }, captchaToken) => {
    if (!supabase) throw new Error("Supabase no configurado");
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name, surname, city }, ...(captchaToken ? { captchaToken } : {}) },
    });
    if (error) throw error;
    return data;
  }, []);

  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
  }, []);

  const signInWithOAuth = useCallback(async (provider) => {
    if (!supabase) throw new Error("Supabase no configurado");
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/` },
    });
    if (error) throw error;
  }, []);

  const signInWithMagicLink = useCallback(async (email, captchaToken) => {
    if (!supabase) throw new Error("Supabase no configurado");
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/`, ...(captchaToken ? { captchaToken } : {}) },
    });
    if (error) throw error;
  }, []);

  const updatePassword = useCallback(async (currentPassword, password) => {
    if (!supabase) throw new Error("Supabase no configurado");
    const { error } = await supabase.auth.updateUser({
      password,
      current_password: currentPassword,
    });
    if (error) throw error;
  }, []);

  const sendPasswordReset = useCallback(async (email, captchaToken) => {
    if (!supabase) throw new Error("Supabase no configurado");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login`,
      ...(captchaToken ? { captchaToken } : {}),
    });
    if (error) throw error;
  }, []);

  const refreshProfile = useCallback(async () => {
    await loadProfile(user);
  }, [loadProfile, user]);

  const mfaListFactors = useCallback(async () => {
    if (!supabase) return { all: [], totp: [] };
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error) throw error;
    return data;
  }, []);

  const mfaEnroll = useCallback(async () => {
    if (!supabase) throw new Error("Supabase no configurado");
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "Villa de Ciria",
    });
    if (error) throw error;
    return data;
  }, []);

  // Verifica un código TOTP. Sin factorId, usa el factor verificado del usuario.
  const mfaChallengeAndVerify = useCallback(
    async (code, factorId) => {
      if (!supabase) throw new Error("Supabase no configurado");
      let id = factorId;
      if (!id) {
        const { data } = await supabase.auth.mfa.listFactors();
        id = (data?.totp || []).find((f) => f.status === "verified")?.id;
      }
      if (!id) throw new Error("No hay 2FA activo en esta cuenta.");
      const { data: ch, error: e1 } = await supabase.auth.mfa.challenge({ factorId: id });
      if (e1) throw e1;
      const { error: e2 } = await supabase.auth.mfa.verify({ factorId: id, challengeId: ch.id, code });
      if (e2) throw e2;
      await refreshAal();
    },
    [refreshAal],
  );

  const mfaUnenroll = useCallback(
    async (factorId) => {
      if (!supabase) throw new Error("Supabase no configurado");
      const { error } = await supabase.auth.mfa.unenroll({ factorId });
      if (error) throw error;
      await refreshAal();
    },
    [refreshAal],
  );

  // El 2FA (TOTP) se pide solo tras un inicio de sesión con email/contraseña.
  // Si la sesión se inició con OAuth (Google/GitHub), no se pide el código.
  const oauthProvider = user?.app_metadata?.provider;
  const signedWithOAuth =
    (aal.methods || []).some((m) => m.method === "oauth") || (oauthProvider && oauthProvider !== "email");
  const needsMfa = Boolean(
    user && !recovering && aal.next === "aal2" && aal.current !== "aal2" && !signedWithOAuth,
  );

  const completePasswordReset = useCallback(async (password) => {
    if (!supabase) throw new Error("Supabase no configurado");
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    setRecovering(false);
  }, []);

  const value = {
    user,
    profile,
    loading,
    isConfigured,
    isAdmin: (profile?.role ?? 0) >= 1,
    isOwner: profile?.role === 2,
    needsMfa,
    recovering,
    recoveryError,
    signIn,
    signUp,
    signInWithOAuth,
    signInWithMagicLink,
    signOut,
    updatePassword,
    sendPasswordReset,
    refreshProfile,
    completePasswordReset,
    mfaListFactors,
    mfaEnroll,
    mfaChallengeAndVerify,
    mfaUnenroll,
  };

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  return useContext(AuthCtx);
}
