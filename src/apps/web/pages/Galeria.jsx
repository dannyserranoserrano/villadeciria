import { useEffect, useState } from "react";
import { getGallery, getGalleryCategories, getVideos } from "@/lib/siteApi";
import GaleriaMultimedia from "../components/GaleriaMultimedia";
import BackButton from "@/components/layout/BackButton";

export default function Galeria() {
  const [gallery, setGallery] = useState([]);
  const [categories, setCategories] = useState([]);
  const [videos, setVideos] = useState([]);

  useEffect(() => {
    getGallery().then(setGallery).catch(() => {});
    getGalleryCategories(true).then(setCategories).catch(() => {});
    getVideos().then(setVideos).catch(() => {});
  }, []);

  return (
    <div>
      <div className="mx-auto max-w-6xl px-4 pt-8">
        <BackButton fallback="/" />
      </div>
      <GaleriaMultimedia gallery={gallery} videos={videos} categories={categories} grid />
    </div>
  );
}
