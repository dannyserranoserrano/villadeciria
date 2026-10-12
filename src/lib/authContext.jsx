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
      })
      .finally(() => mounted && setLoading(false));

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      loadProfile(session?.user ?? null);
    });

    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, [loadProfile]);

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

  const value = {
    user,
    profile,
    loading,
    isConfigured,
    isAdmin: (profile?.role ?? 0) >= 1,
    isOwner: profile?.role === 2,
    signIn,
    signUp,
    signInWithOAuth,
    signInWithMagicLink,
    signOut,
    updatePassword,
    sendPasswordReset,
    refreshProfile,
  };

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  return useContext(AuthCtx);
}
