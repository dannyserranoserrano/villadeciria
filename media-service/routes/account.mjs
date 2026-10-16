// Cuenta propia (borrado, aviso de contraseña) y gestión de usuarios (propietario).
import express from "express";
import {
  sb,
  mailer,
  MAIL_USER,
  emailSite,
  requireAuth,
  requireOwner,
  rateLimit,
  SUPABASE_URL,
  SUPABASE_SECRET_KEY,
  SITE_URL,
} from "../core.mjs";

const router = express.Router();

// Elimina la propia cuenta (el contenido se conserva como «Usuario eliminado»).
router.post("/delete-account", requireAuth, rateLimit({ max: 3 }), async (req, res) => {
  try {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${req.userId}`, {
      method: "DELETE",
      headers: { apikey: SUPABASE_SECRET_KEY, Authorization: `Bearer ${SUPABASE_SECRET_KEY}` },
    });
    if (!r.ok) {
      console.error("delete-account error:", r.status, await r.text());
      return res.status(500).json({ error: "No se pudo eliminar la cuenta." });
    }
    if (mailer && req.userEmail) {
      mailer
        .sendMail({
          from: `Villa de Ciria <${MAIL_USER}>`,
          to: req.userEmail,
          subject: "Tu cuenta de Villa de Ciria se ha eliminado",
          html: `<div style="font-family:sans-serif;font-size:15px;line-height:1.6;color:#1f2937">
            <h2 style="margin:0 0 8px">Hasta pronto</h2>
            <p>Tu cuenta de Villa de Ciria se ha eliminado. Tu contenido se conserva de forma anónima
            («Usuario eliminado»). Si vuelves, serás bienvenido/a.</p>
            <p style="color:#888;font-size:12px">Un saludo, el equipo de Villa de Ciria.</p>${emailSite()}</div>`,
        })
        .catch(() => {});
    }
    console.log(`delete-account: usuario ${req.userId} eliminado`);
    return res.json({ ok: true });
  } catch (err) {
    console.error("delete-account error:", err);
    return res.status(500).json({ error: err.message });
  }
});

// Aviso por correo cuando el usuario cambia su contraseña.
router.post("/password-changed", requireAuth, rateLimit({ max: 5 }), async (req, res) => {
  try {
    if (!mailer || !req.userEmail) return res.json({ ok: true, skipped: true });
    await mailer.sendMail({
      from: `Villa de Ciria <${MAIL_USER}>`,
      to: req.userEmail,
      subject: "Tu contraseña ha cambiado — Villa de Ciria",
      html: `<div style="font-family:sans-serif;font-size:15px;line-height:1.6;color:#1f2937">
        <h2 style="margin:0 0 8px">Contraseña actualizada</h2>
        <p>Tu contraseña de Villa de Ciria se ha cambiado correctamente.</p>
        <p>Si no has sido tú, restablece tu contraseña cuanto antes desde la web.</p>
        <p style="color:#888;font-size:12px">Un saludo, el equipo de Villa de Ciria.</p>${emailSite()}</div>`,
    });
    return res.json({ ok: true });
  } catch (err) {
    console.error("password-changed error:", err);
    return res.status(500).json({ error: err.message });
  }
});

// Lista de usuarios con su correo electrónico (propietario).
router.get("/admin-users", requireOwner, async (_req, res) => {
  try {
    const [pr, au, ns] = await Promise.all([
      sb("profiles?select=id,name,surname,city,role&order=name"),
      fetch(`${SUPABASE_URL}/auth/v1/admin/users?per_page=1000`, {
        headers: { apikey: SUPABASE_SECRET_KEY, Authorization: `Bearer ${SUPABASE_SECRET_KEY}` },
      }).then((r) => r.json()),
      sb("newsletter_subscriptions?select=user_id,enabled"),
    ]);
    const profiles = await pr.json();
    const subs = await ns.json();
    const emailById = {};
    for (const u of au?.users || []) emailById[u.id] = u.email;
    const notifById = {};
    for (const s of Array.isArray(subs) ? subs : []) notifById[s.user_id] = s.enabled;
    const users = (Array.isArray(profiles) ? profiles : []).map((p) => ({
      ...p,
      email: emailById[p.id] || null,
      notifications: notifById[p.id] !== false,
    }));
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Edita los datos de un usuario (nombre, apellidos, ciudad, rol).
router.post("/admin-user-update", requireOwner, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const id = String(req.body?.id || "");
    if (!id) return res.status(400).json({ error: "Falta id" });
    const tr = await sb(`profiles?id=eq.${id}&select=role`);
    const [target] = await tr.json();
    if (!target) return res.status(404).json({ error: "Usuario no encontrado" });
    const fields = {};
    for (const f of ["name", "surname", "city"]) {
      if (typeof req.body[f] === "string") fields[f] = req.body[f].slice(0, 120);
    }
    if (typeof req.body.role === "number") {
      if (Number(target.role) === 2 && req.body.role !== 2) {
        return res.status(400).json({ error: "No se puede cambiar el rol del propietario." });
      }
      fields.role = Math.max(0, Math.min(2, req.body.role));
    }
    if (!Object.keys(fields).length) return res.status(400).json({ error: "Nada que actualizar" });
    await sb(`profiles?id=eq.${id}`, { method: "PATCH", body: JSON.stringify(fields) });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Envía al usuario un correo para restablecer su contraseña.
router.post("/admin-user-reset", requireOwner, rateLimit({ max: 10 }), async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim();
    if (!email) return res.status(400).json({ error: "Falta el correo del usuario" });
    if (!mailer) return res.status(503).json({ error: "Correo no configurado" });
    const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/generate_link`, {
      method: "POST",
      headers: { apikey: SUPABASE_SECRET_KEY, Authorization: `Bearer ${SUPABASE_SECRET_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ type: "recovery", email, redirect_to: `${SITE_URL}/login` }),
    });
    const d = await r.json();
    const tokenHash = d.properties?.hashed_token || d.hashed_token;
    if (d.error || !tokenHash) {
      return res.status(400).json({ error: d.error?.message || d.msg || "No se pudo generar el enlace" });
    }
    // Enlace propio con token_hash: el cliente lo verifica con verifyOtp (no
    // depende del flujo PKCE/implícito ni de la Redirect URL de Supabase).
    const link = `${SITE_URL}/login?token_hash=${encodeURIComponent(tokenHash)}&type=recovery`;
    await mailer.sendMail({
      from: `Villa de Ciria <${MAIL_USER}>`,
      to: email,
      subject: "Restablece tu contraseña — Villa de Ciria",
      html: `<div style="font-family:sans-serif;font-size:15px;line-height:1.6;color:#1f2937">
        <h2 style="margin:0 0 8px">Restablecer contraseña</h2>
        <p>Pulsa este enlace para crear una contraseña nueva:</p>
        <p><a href="${link}">Restablecer contraseña</a></p>
        <p style="color:#888;font-size:12px">Si no lo has pedido, ignora este correo.</p>${emailSite()}</div>`,
    });
    res.json({ ok: true, to: email });
  } catch (err) {
    console.error("admin-user-reset:", err);
    res.status(500).json({ error: err.message });
  }
});

// Activa/desactiva las notificaciones (email) de un usuario.
router.post("/admin-user-notifications", requireOwner, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const id = String(req.body?.id || "");
    if (!id) return res.status(400).json({ error: "Falta id" });
    const enabled = req.body?.enabled !== false;
    const body = { enabled, event_notices: enabled, new_activities: enabled, new_gallery: enabled, reminders: enabled };
    const r = await sb(`newsletter_subscriptions?user_id=eq.${id}&select=user_id`);
    const rows = await r.json();
    if (Array.isArray(rows) && rows.length) {
      await sb(`newsletter_subscriptions?user_id=eq.${id}`, { method: "PATCH", body: JSON.stringify(body) });
    } else {
      const au = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${id}`, {
        headers: { apikey: SUPABASE_SECRET_KEY, Authorization: `Bearer ${SUPABASE_SECRET_KEY}` },
      }).then((x) => x.json());
      if (!au?.email) return res.status(400).json({ error: "El usuario no tiene correo" });
      await sb("newsletter_subscriptions", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ user_id: id, email: au.email, ...body }),
      });
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
