import { supabase } from "./supabase";

function client() {
  if (!supabase) throw new Error("Supabase no configurado");
  return supabase;
}

export async function getPlaces() {
  const { data, error } = await client().from("site_places").select("*").order("position");
  if (error) throw error;
  return data ?? [];
}

export async function getInfo() {
  const { data, error } = await client().from("site_info").select("*");
  if (error) throw error;
  return data ?? [];
}

export async function getActivities() {
  const { data, error } = await client().from("site_activities").select("*").order("position");
  if (error) throw error;
  return data ?? [];
}

export async function getFestivities() {
  const { data, error } = await client().from("site_festivities").select("*").order("position");
  if (error) throw error;
  return data ?? [];
}

export async function getVideos() {
  const { data, error } = await client().from("site_videos").select("*").order("position");
  if (error) throw error;
  return data ?? [];
}

export async function getGalleryLikes(imageId) {
  const { data, error } = await client().rpc("gallery_like_count", { p_image_id: imageId });
  if (error) throw error;
  return data ?? 0;
}

export async function hasGalleryLike(userId, imageId) {
  const { data, error } = await client().rpc("gallery_user_liked", { p_user_id: userId, p_image_id: imageId });
  if (error) throw error;
  return !!data;
}

export async function toggleGalleryLike(userId, imageId) {
  // Check if already liked
  const liked = await hasGalleryLike(userId, imageId);
  if (liked) {
    const { error } = await client().from("gallery_likes").delete().eq("user_id", userId).eq("image_id", imageId);
    if (error) throw error;
    return false;
  } else {
    const { error } = await client().from("gallery_likes").insert({ user_id: userId, image_id: imageId });
    if (error) throw error;
    return true;
  }
}

export async function getGallery(category) {
  let q = client().from("site_gallery").select("*").order("position");
  if (category) q = q.eq("category", category);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

export async function getLegal() {
  const { data, error } = await client().from("site_legal").select("*");
  if (error) throw error;
  return data ?? [];
}

// Escritura (solo admin, vía RLS)
export async function addGalleryImage({ category, group_title, image }) {
  const { error } = await client()
    .from("site_gallery")
    .insert({ category, group_title: group_title || null, image });
  if (error) throw error;
}

export async function deleteGalleryImage(id) {
  const { error } = await client().from("site_gallery").delete().eq("id", id);
  if (error) throw error;
}

// Categorías de la galería
export async function getGalleryCategories(onlyVisible = false) {
  let q = client().from("site_gallery_categories").select("*").order("position");
  if (onlyVisible) q = q.eq("visible", true);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

export async function addGalleryCategory(cat) {
  const { error } = await client().from("site_gallery_categories").insert(cat);
  if (error) throw error;
}

export async function updateGalleryCategory(key, fields) {
  const { error } = await client().from("site_gallery_categories").update(fields).eq("key", key);
  if (error) throw error;
}

export async function deleteGalleryCategory(key) {
  const { error } = await client().from("site_gallery_categories").delete().eq("key", key);
  if (error) throw error;
}

// Subcategorías de galería
export async function getSubcategories(category) {
  let q = client().from("site_gallery_subcategories").select("*").order("position");
  if (category) q = q.eq("category", category);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

export async function addSubcategory({ category, title }) {
  const { error } = await client().from("site_gallery_subcategories").insert({ category, title });
  if (error) throw error;
}

export async function updateSubcategory(id, fields) {
  const { error } = await client().from("site_gallery_subcategories").update(fields).eq("id", id);
  if (error) throw error;
}

export async function deleteSubcategory(id) {
  const { error } = await client().from("site_gallery_subcategories").delete().eq("id", id);
  if (error) throw error;
}

export async function updateGalleryImage(id, fields) {
  const { error } = await client().from("site_gallery").update(fields).eq("id", id);
  if (error) throw error;
}

// Vídeos
export async function addVideo({ youtube_id, title }) {
  const { error } = await client().from("site_videos").insert({ youtube_id, title });
  if (error) throw error;
}

export async function deleteVideo(id) {
  const { error } = await client().from("site_videos").delete().eq("id", id);
  if (error) throw error;
}

// Suscripción a correos informativos
export async function getMySubscription(userId) {
  const { data, error } = await client()
    .from("newsletter_subscriptions")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function setSubscription(values) {
  const { error } = await client()
    .from("newsletter_subscriptions")
    .upsert(values, { onConflict: "user_id" });
  if (error) throw error;
}

// Imágenes de eventos ("Eventos realizados")
export async function getEventImages(eventId) {
  const { data, error } = await client()
    .from("event_images")
    .select("*, profiles(name, surname)")
    .eq("event_id", eventId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function deleteEventImage(id) {
  const { error } = await client().from("event_images").delete().eq("id", id);
  if (error) throw error;
}

export async function getEventsWithImages() {
  const { data, error } = await client()
    .from("event_images")
    .select("id,event_id,image,events(id,name)");
  if (error) throw error;
  const map = {};
  for (const r of data ?? []) {
    const ev = r.events;
    if (!ev) continue;
    map[ev.id] = map[ev.id] || { id: ev.id, name: ev.name, images: [], items: [] };
    map[ev.id].images.push(r.image);
    map[ev.id].items.push({ id: r.id, image: r.image });
  }
  return Object.values(map);
}

// Comunidad (grupos de WhatsApp / enlaces)
export async function getCommunityLinks(onlyVisible = false) {
  let q = client().from("community_links").select("*").order("position");
  if (onlyVisible) q = q.eq("visible", true);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

export async function addCommunityLink(link) {
  const { error } = await client().from("community_links").insert(link);
  if (error) throw error;
}

export async function updateCommunityLink(id, fields) {
  const { error } = await client().from("community_links").update(fields).eq("id", id);
  if (error) throw error;
}

export async function deleteCommunityLink(id) {
  const { error } = await client().from("community_links").delete().eq("id", id);
  if (error) throw error;
}

// Moderación: reportes
export async function reportContent({ image, reason, kind, content_id }) {
  const { error } = await client().from("content_reports").insert({ image, reason, kind, content_id });
  if (error) throw error;
}

export async function getReports() {
  const { data, error } = await client()
    .from("content_reports")
    .select("*")
    .eq("resolved", false)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function resolveReport(id) {
  const { error } = await client().from("content_reports").update({ resolved: true }).eq("id", id);
  if (error) throw error;
}

export async function deleteReport(id) {
  const { error } = await client().from("content_reports").delete().eq("id", id);
  if (error) throw error;
}

export async function deleteImagesByUrl(image) {
  await client().from("site_gallery").delete().eq("image", image);
  await client().from("event_images").delete().eq("image", image);
}

// Métodos de pago
export async function getPaymentMethods() {
  const { data, error } = await client().from("payment_methods").select("*").order("position");
  if (error) throw error;
  return data ?? [];
}

export async function addPaymentMethod(pm) {
  const { error } = await client().from("payment_methods").insert(pm);
  if (error) throw error;
}

export async function updatePaymentMethod(id, fields) {
  const { error } = await client().from("payment_methods").update(fields).eq("id", id);
  if (error) throw error;
}

export async function deletePaymentMethod(id) {
  const { error } = await client().from("payment_methods").delete().eq("id", id);
  if (error) throw error;
}

// Lotería: ofertas y apuntes
export async function getLotteryOffers() {
  const { data, error } = await client()
    .from("lottery_offers")
    .select("*, profiles(name, surname), payment_methods(name)")
    .eq("active", true)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

// Apuntes del propio usuario (con la oferta), para «Mis loterías» e historial.
export async function getMyLotteryEntries(userId) {
  const { data, error } = await client()
    .from("lottery_entries")
    .select("*, lottery_offers(id,title,number,deadline,active,payment_methods(name)), payment_methods(name)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function addLotteryOffer(offer) {
  const { error } = await client().from("lottery_offers").insert(offer);
  if (error) throw error;
}

export async function deleteLotteryOffer(id) {
  const { error } = await client().from("lottery_offers").delete().eq("id", id);
  if (error) throw error;
}

export async function getLotteryEntries(offerId) {
  const { data, error } = await client()
    .from("lottery_entries")
    .select("*, payment_methods(name)")
    .eq("offer_id", offerId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function addLotteryEntry(entry) {
  const { error } = await client().from("lottery_entries").insert(entry);
  if (error) throw error;
}

export async function updateLotteryEntry(id, fields) {
  const { error } = await client().from("lottery_entries").update(fields).eq("id", id);
  if (error) throw error;
}

export async function deleteLotteryEntry(id) {
  const { error } = await client().from("lottery_entries").delete().eq("id", id);
  if (error) throw error;
}

// Total de boletos vendidos de una oferta (agregado público, sin compradores).
export async function getLotteryTotal(offerId) {
  const { data, error } = await client().rpc("lottery_total", { p_offer_id: offerId });
  if (error) throw error;
  return data ?? 0;
}

// Aviso de retirada de una compra (lo envía por email notify-events.mjs).
export async function addLotteryRemoval(row) {
  const { error } = await client().from("lottery_removals").insert(row);
  if (error) throw error;
}

// Notificaciones push
export async function savePushSubscription(userId, subscription) {
  const { error } = await client()
    .from("push_subscriptions")
    .upsert({ user_id: userId, subscription }, { onConflict: "user_id" });
  if (error) throw error;
}

export async function deletePushSubscription(userId) {
  const { error } = await client().from("push_subscriptions").delete().eq("user_id", userId);
  if (error) throw error;
}

export async function getMyPushSubscription(userId) {
  const { data, error } = await client()
    .from("push_subscriptions")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// Chat de la comunidad
export async function getMessages(limit = 100) {
  const { data, error } = await client()
    .from("messages")
    .select("id,content,created_at,user_id,edited_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data || []).reverse();
}

export async function sendMessage(userId, content) {
  const { error } = await client().from("messages").insert({ user_id: userId, content: content.trim() });
  if (error) throw error;
}

export async function deleteMessage(id) {
  const { error } = await client().from("messages").delete().eq("id", id);
  if (error) throw error;
}

export async function updateMessage(id, content) {
  const { error } = await client()
    .from("messages")
    .update({ content: content.trim(), edited_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

export async function listProfileNames() {
  const { data, error } = await client().from("profiles").select("id,name,surname");
  if (error) throw error;
  return data || [];
}

export function subscribeMessages({ onInsert, onDelete, onUpdate } = {}) {
  let channel = client().channel("messages");
  if (onInsert) {
    channel = channel.on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, onInsert);
  }
  if (onDelete) {
    channel = channel.on("postgres_changes", { event: "DELETE", schema: "public", table: "messages" }, onDelete);
  }
  if (onUpdate) {
    channel = channel.on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages" }, onUpdate);
  }
  return channel.subscribe();
}

export function unsubscribe(channel) {
  if (channel) client().removeChannel(channel);
}

// Estadísticas del pueblo (contadores; vía función SECURITY DEFINER para no exponer perfiles)
export async function getStats() {
  const { data, error } = await client().rpc("public_stats");
  if (error) throw error;
  return data ?? { events: 0, photos: 0, users: 0 };
}

// Estadísticas de avisos (suscriptores y push) para el panel.
export async function getNotifyStats() {
  const { data, error } = await client().rpc("notify_stats");
  if (error) throw error;
  return data ?? { subscribers: 0, subscribers_total: 0, push: 0 };
}

// Encola un correo de confirmación al propio usuario (lo envía notify-events.mjs).
export async function queueEmail({ to_email, subject, html }) {
  const { error } = await client().from("email_queue").insert({ to_email, subject, html });
  if (error) throw error;
}

// Registro de preguntas del asistente (para saber qué se pide más).
export async function logChatQuestion(question) {
  const q = String(question || "").trim().slice(0, 500);
  if (q.length < 2) return;
  await client().from("chat_logs").insert({ question: q });
}

export async function getChatLogs(limit = 500) {
  const { data, error } = await client()
    .from("chat_logs")
    .select("id,question,created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
}

// Moderación con IA de visión (avisos de imágenes sensibles).
export async function getModerationFlags() {
  const { data, error } = await client()
    .from("moderation_flags")
    .select("*")
    .eq("resolved", false)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function resolveModerationFlag(id) {
  const { error } = await client().from("moderation_flags").update({ resolved: true }).eq("id", id);
  if (error) throw error;
}

export async function deleteModerationFlag(id) {
  const { error } = await client().from("moderation_flags").delete().eq("id", id);
  if (error) throw error;
}

// Encuestas
export async function saveQuizScore(userId, score, total, level) {
  const { error } = await client().from("quiz_scores").insert({ user_id: userId, score, total, level });
  if (error) throw error;
}

export async function getQuizLeaderboard(level = null, limit = 5) {
  const { data, error } = await client().rpc("quiz_leaderboard", { p_limit: limit, p_level: level });
  if (error) throw error;
  return data || [];
}

export async function getPolls({ includeInactive = false } = {}) {
  let q = client().from("polls").select("id,question,options,active,created_at,ends_at").order("created_at", { ascending: false });
  if (!includeInactive) q = q.eq("active", true);
  const { data, error } = await q;
  if (error) throw error;
  return data || [];
}

export async function addPoll(poll) {
  const { error } = await client().from("polls").insert(poll);
  if (error) throw error;
}

export async function deletePoll(id) {
  const { error } = await client().from("polls").delete().eq("id", id);
  if (error) throw error;
}

export async function getPollVotes(pollId) {
  const { data, error } = await client().from("poll_votes").select("option_index,user_id").eq("poll_id", pollId);
  if (error) throw error;
  return data || [];
}

export async function votePoll(pollId, userId, optionIndex) {
  const { error } = await client()
    .from("poll_votes")
    .upsert({ poll_id: pollId, user_id: userId, option_index: optionIndex }, { onConflict: "poll_id,user_id" });
  if (error) throw error;
}

// Noticias/sugerencias de la portada
export async function getHomeTips() {
  const { data, error } = await client().from("home_tips").select("*").eq("active", true).order("position");
  if (error) throw error;
  return data ?? [];
}

export async function addHomeTip(tip) {
  const { error } = await client().from("home_tips").insert(tip);
  if (error) throw error;
}

// Añade un home_tip desde el cuerpo de un mensaje WhatsApp.
// El admin proporciona el texto; se usa un icono por defecto y se añade al final.
export async function addWaSuggestion(text) {
  const { data: tips } = await client().from("home_tips").select("position").order("position", { ascending: false }).limit(1);
  const last = (await tips.json())[0] || { position: -1 };
  const position = (last.position ?? -1) + 1;
  const tip = { text, icon: "ri-lightbulb-line", position, active: true };
  const { error } = await client().from("home_tips").insert(tip);
  if (error) throw error;
  return tip;
}

export async function updateHomeTip(id, fields) {
  const { error } = await client().from("home_tips").update(fields).eq("id", id);
  if (error) throw error;
}

export async function deleteHomeTip(id) {
  const { error } = await client().from("home_tips").delete().eq("id", id);
  if (error) throw error;
}

export async function getAllHomeTips() {
  const { data, error } = await client().from("home_tips").select("*").order("position");
  if (error) throw error;
  return data ?? [];
}
