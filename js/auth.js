/* ============================================================
   Villa de Ciria — Login unificado (Supabase Auth)
   - Cuenta en el navbar (login/registro y menú de usuario)
   - SSO entre villadeciria.com y kedamos.villadeciria.com
     mediante cookie en el dominio .villadeciria.com
   ============================================================ */
(function () {
  "use strict";

  var SUPABASE_URL = "https://uqwsknfgbpfzfahpgngh.supabase.co";
  var SUPABASE_KEY = "sb_publishable_cmq-XrFb2U-xEeAuskY_YA_i_MFQanX";
  var KEDAMOS = "https://kedamos.villadeciria.com";

  if (!window.supabase || !window.supabase.createClient) {
    console.warn("[auth] supabase-js no cargado");
    return;
  }

  // --- Almacenamiento en cookie para compartir la sesión entre subdominios ---
  function createCookieStorage(domain) {
    var secure = window.location.protocol === "https:" ? "; Secure" : "";
    var base = "; Path=/; Domain=" + domain + "; SameSite=Lax" + secure;
    return {
      getItem: function (key) {
        var m = document.cookie.match(
          new RegExp("(?:^|; )" + key.replace(/([.$?*|{}()[\]\\/+^])/g, "\\$1") + "=([^;]*)")
        );
        return m ? decodeURIComponent(m[1]) : null;
      },
      setItem: function (key, value) {
        document.cookie = key + "=" + encodeURIComponent(value) + base;
      },
      removeItem: function (key) {
        document.cookie = key + "=; Max-Age=0" + base;
      },
    };
  }

  var host = window.location.hostname;
  var onProdDomain = /(^|\.)villadeciria\.com$/.test(host);
  var authOptions = {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: "pkce",
  };
  if (onProdDomain) authOptions.storage = createCookieStorage(".villadeciria.com");

  var supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: authOptions,
  });

  var state = { user: null, profile: null, mode: "login", busy: false };

  // ---------------- UI: cuenta en el navbar ----------------
  function el(html) {
    var t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function render() {
    var desktop = document.getElementById("accountArea");
    var mobile = document.getElementById("accountAreaMobile");
    if (!desktop && !mobile) return;

    var name = (state.profile && state.profile.name) || (state.user && state.user.email) || "";
    var isAdmin = state.profile && state.profile.role === 1;

    var desktopHtml = state.user
      ? '<div class="relative">' +
        '<button id="accountToggle" class="text-white hover:text-primary transition-colors inline-flex items-center gap-2">' +
        '<i class="ri-user-3-line"></i><span>' + esc(name) + "</span>" +
        '<i class="ri-arrow-down-s-line"></i></button>' +
        '<div id="accountMenu" class="hidden absolute right-0 mt-2 w-52 bg-white rounded-lg shadow-lg py-2 text-gray-700 z-50">' +
        '<a href="' + KEDAMOS + '" class="block px-4 py-2 hover:bg-gray-100">Kedamos</a>' +
        '<a href="' + KEDAMOS + '/eventos/nuevo" class="block px-4 py-2 hover:bg-gray-100">Crear evento</a>' +
        '<a href="' + KEDAMOS + '/mis-reservas" class="block px-4 py-2 hover:bg-gray-100">Mis reservas</a>' +
        '<a href="' + KEDAMOS + '/perfil" class="block px-4 py-2 hover:bg-gray-100">Mi perfil</a>' +
        (isAdmin
          ? '<a href="' + KEDAMOS + '/actividades" class="block px-4 py-2 hover:bg-gray-100">Actividades</a>' +
            '<a href="' + KEDAMOS + '/usuarios" class="block px-4 py-2 hover:bg-gray-100">Usuarios</a>'
          : "") +
        '<button id="logoutBtn" class="block w-full text-left px-4 py-2 hover:bg-gray-100 text-red-600">Salir</button>' +
        "</div></div>"
      : '<button id="loginBtn" class="text-white hover:text-primary transition-colors inline-flex items-center gap-2">' +
        '<i class="ri-user-3-line"></i><span>Entrar</span></button>';

    var mobileHtml = state.user
      ? '<div class="space-y-2 text-white">' +
        '<p class="font-medium">' + esc(name) + "</p>" +
        '<a href="' + KEDAMOS + '" class="block hover:text-primary">Kedamos</a>' +
        '<a href="' + KEDAMOS + '/eventos/nuevo" class="block hover:text-primary">Crear evento</a>' +
        '<a href="' + KEDAMOS + '/mis-reservas" class="block hover:text-primary">Mis reservas</a>' +
        '<a href="' + KEDAMOS + '/perfil" class="block hover:text-primary">Mi perfil</a>' +
        (isAdmin
          ? '<a href="' + KEDAMOS + '/actividades" class="block hover:text-primary">Actividades</a>' +
            '<a href="' + KEDAMOS + '/usuarios" class="block hover:text-primary">Usuarios</a>'
          : "") +
        '<button id="logoutBtnMobile" class="block text-red-400 hover:text-red-300">Salir</button></div>'
      : '<button id="loginBtnMobile" class="text-white hover:text-primary inline-flex items-center gap-2">' +
        '<i class="ri-user-3-line"></i><span>Entrar</span></button>';

    if (desktop) desktop.innerHTML = desktopHtml;
    if (mobile) mobile.innerHTML = mobileHtml;

    wireAccount();
  }

  function wireAccount() {
    var toggle = document.getElementById("accountToggle");
    var menu = document.getElementById("accountMenu");
    if (toggle && menu) {
      toggle.addEventListener("click", function (e) {
        e.stopPropagation();
        menu.classList.toggle("hidden");
      });
      document.addEventListener("click", function () {
        menu.classList.add("hidden");
      });
    }
    ["loginBtn", "loginBtnMobile"].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.addEventListener("click", function () { openModal("login"); });
    });
    ["logoutBtn", "logoutBtnMobile"].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.addEventListener("click", logout);
    });
  }

  // ---------------- UI: modal ----------------
  function openModal(mode) {
    state.mode = mode;
    var modal = document.getElementById("authModal");
    if (!modal) return;
    setMode(mode);
    modal.classList.remove("hidden");
  }

  function setMode(mode) {
    state.mode = mode;
    var showName = mode === "register";
    var nameFields = document.getElementById("authNameFields");
    if (nameFields) nameFields.classList.toggle("hidden", !showName);

    var title = document.getElementById("authTitle");
    var subtitle = document.getElementById("authSubtitle");
    var submit = document.getElementById("authSubmit");
    var sw = document.getElementById("authSwitch");
    var forgot = document.getElementById("authForgot");

    if (mode === "login") {
      if (title) title.textContent = "Entrar";
      if (subtitle) subtitle.textContent = "Accede para crear y apuntarte a los eventos del pueblo.";
      if (submit) submit.textContent = "Entrar";
      if (sw) sw.textContent = "¿No tienes cuenta? Regístrate";
      if (forgot) forgot.classList.remove("hidden");
    } else if (mode === "register") {
      if (title) title.textContent = "Crear cuenta";
      if (subtitle) subtitle.textContent = "Regístrate para participar en los eventos de Ciria.";
      if (submit) submit.textContent = "Registrarme";
      if (sw) sw.textContent = "¿Ya tienes cuenta? Entra";
      if (forgot) forgot.classList.add("hidden");
    } else if (mode === "forgot") {
      if (title) title.textContent = "Recuperar contraseña";
      if (subtitle) subtitle.textContent = "Te enviaremos un enlace a tu correo.";
      if (submit) submit.textContent = "Enviar enlace";
      if (sw) sw.textContent = "Volver a entrar";
      if (forgot) forgot.classList.add("hidden");
    }
    showMsg("authError", "");
    showMsg("authInfo", "");
  }

  function showMsg(id, text) {
    var p = document.getElementById(id);
    if (!p) return;
    if (text) { p.textContent = text; p.classList.remove("hidden"); }
    else { p.textContent = ""; p.classList.add("hidden"); }
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (state.busy) return;
    var email = (document.getElementById("authEmail") || {}).value || "";
    var password = (document.getElementById("authPassword") || {}).value || "";
    showMsg("authError", "");
    showMsg("authInfo", "");
    state.busy = true;
    var submit = document.getElementById("authSubmit");
    var original = submit ? submit.textContent : "";
    if (submit) submit.disabled = true;

    try {
      if (state.mode === "forgot") {
        var r = await supabase.auth.resetPasswordForEmail(email, { redirectTo: KEDAMOS + "/login" });
        if (r.error) throw r.error;
        showMsg("authInfo", "Te hemos enviado un correo para restablecer la contraseña.");
        return;
      }
      if (state.mode === "register") {
        var name = (document.getElementById("authName") || {}).value || "";
        var surname = (document.getElementById("authSurname") || {}).value || "";
        var city = (document.getElementById("authCity") || {}).value || "";
        var res = await supabase.auth.signUp({
          email: email,
          password: password,
          options: { data: { name: name, surname: surname, city: city } },
        });
        if (res.error) throw res.error;
        if (res.data && res.data.session) {
          closeModal();
        } else {
          showMsg("authInfo", "Te hemos enviado un correo para confirmar tu cuenta.");
        }
        return;
      }
      // login
      var li = await supabase.auth.signInWithPassword({ email: email, password: password });
      if (li.error) throw li.error;
      closeModal();
    } catch (err) {
      showMsg("authError", (err && err.message) || "Ha ocurrido un error.");
    } finally {
      state.busy = false;
      if (submit) { submit.disabled = false; submit.textContent = original; }
    }
  }

  function closeModal() {
    var modal = document.getElementById("authModal");
    if (modal) modal.classList.add("hidden");
    var pw = document.getElementById("authPassword");
    if (pw) pw.value = "";
    showMsg("authError", "");
    showMsg("authInfo", "");
  }

  async function logout() {
    try { await supabase.auth.signOut(); } catch (e) { /* ignore */ }
    state.user = null;
    state.profile = null;
    render();
  }

  // ---------------- Sesión ----------------
  async function refresh() {
    var s = await supabase.auth.getSession();
    var user = s.data && s.data.session ? s.data.session.user : null;
    state.user = user;
    state.profile = null;
    if (user) {
      try {
        var p = await supabase.from("profiles").select("name,surname,role").eq("id", user.id).maybeSingle();
        state.profile = p.data || null;
      } catch (e) { /* ignore */ }
    }
    render();
  }

  function wireModal() {
    var form = document.getElementById("authForm");
    if (form) form.addEventListener("submit", onSubmit);
    var close = document.getElementById("closeAuthModal");
    if (close) close.addEventListener("click", closeModal);
    var modal = document.getElementById("authModal");
    if (modal) modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
    var sw = document.getElementById("authSwitch");
    if (sw) sw.addEventListener("click", function () {
      setMode(state.mode === "register" ? "login" : "register");
    });
    var forgot = document.getElementById("authForgot");
    if (forgot) forgot.addEventListener("click", function () { setMode("forgot"); });
  }

  function init() {
    wireModal();
    refresh();
    supabase.auth.onAuthStateChange(function () { refresh(); });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // Exponer para depuración
  window.kdAuth = { client: supabase, open: openModal, logout: logout };
})();
