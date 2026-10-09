import { describe, expect, it, vi } from "vitest";

// Mock del cliente Supabase con un builder "thenable" encadenable.
vi.mock("@/lib/supabase", () => {
  const rows = [{ id: 1, name: "Ruta senderista", category: "calles" }];
  const response = { data: rows, error: null };
  const builder = {
    select: () => builder,
    order: () => builder,
    eq: () => builder,
    insert: () => Promise.resolve({ error: null }),
    upsert: () => Promise.resolve({ error: null }),
    delete: () => builder,
    maybeSingle: () => Promise.resolve({ data: rows[0], error: null }),
    single: () => Promise.resolve({ data: rows[0], error: null }),
    then: (resolve) => Promise.resolve(response).then(resolve),
  };
  return { supabase: { from: () => builder }, isConfigured: true };
});

import {
  addGalleryImage,
  getActivities,
  getGallery,
  getMySubscription,
  getPlaces,
  getVideos,
  deleteGalleryImage,
  setSubscription,
} from "@/lib/siteApi";

describe("siteApi (lecturas públicas)", () => {
  it("getPlaces devuelve un array", async () => {
    expect(Array.isArray(await getPlaces())).toBe(true);
  });
  it("getGallery devuelve un array", async () => {
    expect(Array.isArray(await getGallery())).toBe(true);
  });
  it("getActivities devuelve un array", async () => {
    expect(Array.isArray(await getActivities())).toBe(true);
  });
  it("getVideos devuelve un array", async () => {
    expect(Array.isArray(await getVideos())).toBe(true);
  });
});

describe("siteApi (escrituras admin)", () => {
  it("addGalleryImage no lanza", async () => {
    await expect(
      addGalleryImage({ category: "calles", image: "https://x/y.webp" }),
    ).resolves.toBeUndefined();
  });
  it("deleteGalleryImage no lanza", async () => {
    await expect(deleteGalleryImage(1)).resolves.toBeUndefined();
  });
});

describe("siteApi (suscripción)", () => {
  it("getMySubscription devuelve un objeto o null", async () => {
    const s = await getMySubscription("uid");
    expect(s === null || typeof s === "object").toBe(true);
  });
  it("setSubscription no lanza", async () => {
    await expect(setSubscription({ user_id: "uid", email: "a@b.com", enabled: true })).resolves.toBeUndefined();
  });
});
