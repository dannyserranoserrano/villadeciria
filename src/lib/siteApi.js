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

