import { supabase } from "./supabase";
import { reindexAssistant } from "./media";

function client() {
  if (!supabase) throw new Error("Supabase no configurado. Revisa el .env");
  return supabase;
}

// ---------- Actividades ----------
export async function listActivities() {
  const { data, error } = await client()
    .from("activities")
    .select("*")
    .order("name", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createActivity({ name, pay, icon }) {
  const { data, error } = await client()
    .from("activities")
    .insert({ name, pay, icon: icon || null })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateActivity(id, { name, pay, icon }) {
  const { error } = await client()
    .from("activities")
    .update({ name, pay, icon: icon || null })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteActivity(id) {
  const { error } = await client().from("activities").delete().eq("id", id);
  if (error) throw error;
}

// ---------- Eventos ----------
const EVENT_SELECT = "*, activities(id, name, pay, icon), profiles(name, surname), payment_methods(id, name, type)";

export async function listEvents({ onlyUpcoming = false } = {}) {
  let query = client().from("events").select(EVENT_SELECT).order("date_activity", { ascending: true });
  if (onlyUpcoming) query = query.gte("date_activity", new Date().toISOString());
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function getEvent(id) {
  const { data, error } = await client()
    .from("events")
    .select(EVENT_SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createEvent({ activityId, name, description, price, dateActivity, userId, icon, paymentMethodId, paymentLink, paymentDetails, signupDeadline, contactEmail, signupEnabled = true, capacity }) {
  const priceValue = price === "" || price === null || price === undefined ? null : Number(price);
  const capValue = capacity === "" || capacity === null || capacity === undefined ? null : Number(capacity);
  const { data, error } = await client()
    .from("events")
    .insert({
      activity_id: activityId,
      name,
      description,
      price: priceValue,
      capacity: capValue,
      date_activity: dateActivity,
      user_create_id: userId,
      icon,
      payment_method_id: paymentMethodId || null,
      payment_link: paymentLink || null,
      payment_details: paymentDetails || null,
      signup_deadline: signupDeadline || null,
      contact_email: contactEmail || null,
      signup_enabled: signupEnabled !== false,
    })
    .select()
    .single();
  if (error) throw error;

  // El creador queda inscrito automáticamente (solo si el evento admite inscripción).
  if (signupEnabled !== false) {
    const { error: reserveError } = await client()
      .from("reserves")
      .insert({ event_id: data.id, user_id: userId });
    // 23505 = unique_violation (ya inscrito): no es un error real
    if (reserveError && reserveError.code !== "23505") throw reserveError;
  }

  reindexAssistant(true).catch(() => {}); // el asistente aprende el evento nuevo
  return data;
}

export async function updateEvent(id, { activity_id, name, description, price, date_activity, icon, payment_method_id, payment_link, payment_details, signup_deadline, signup_enabled, capacity }) {
  const priceValue = price === "" || price === null || price === undefined ? null : Number(price);
  const capValue = capacity === "" || capacity === null || capacity === undefined ? null : Number(capacity);
  const { error } = await client()
    .from("events")
    .update({ activity_id, name, description, price: priceValue, capacity: capValue, date_activity, icon, payment_method_id: payment_method_id || null, payment_link: payment_link || null, payment_details: payment_details || null, signup_deadline: signup_deadline || null, signup_enabled: signup_enabled !== false })
    .eq("id", id);
  if (error) throw error;
  reindexAssistant(true).catch(() => {}); // el asistente aprende el cambio
}

export async function deleteEvent(id) {
  const { error } = await client().from("events").delete().eq("id", id);
  if (error) throw error;
  reindexAssistant(true).catch(() => {});
}

// ---------- Reservas ----------
export async function listReservesForEvent(eventId) {
  const { data, error } = await client()
    .from("reserves")
    .select("id, event_id, user_id, created_at, guests, profiles(name, surname)")
    .eq("event_id", eventId);
  if (error) throw error;
  return data ?? [];
}

export async function listMyReserves(userId) {
  const { data, error } = await client()
    .from("reserves")
    .select("id, event_id, created_at, guests, events(id, name, date_activity, price)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createReserve(eventId, userId) {
  const { error } = await client().from("reserves").insert({ event_id: eventId, user_id: userId });
  if (error) throw error;
}

// Acompañantes de una inscripción (solo el dueño; lo garantiza la RLS).
export async function updateReserveGuests(reserveId, guests) {
  const { error } = await client().from("reserves").update({ guests }).eq("id", reserveId);
  if (error) throw error;
}

export async function deleteReserve(reserveId) {
  const { error } = await client().from("reserves").delete().eq("id", reserveId);
  if (error) throw error;
}

// ---------- Lista de espera ----------
export async function listEventWaitlist(eventId) {
  const { data, error } = await client()
    .from("event_waitlist")
    .select("id, event_id, user_id, notified, created_at, profiles(name, surname)")
    .eq("event_id", eventId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function joinEventWaitlist(eventId, userId) {
  const { error } = await client().from("event_waitlist").insert({ event_id: eventId, user_id: userId });
  if (error && error.code !== "23505") throw error;
}

export async function leaveEventWaitlist(eventId, userId) {
  const { error } = await client().from("event_waitlist").delete().eq("event_id", eventId).eq("user_id", userId);
  if (error) throw error;
}

// ---------- Perfiles (admin) ----------
export async function updateProfile(id, fields) {
  const { error } = await client().from("profiles").update(fields).eq("id", id);
  if (error) throw error;
}
