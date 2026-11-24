import { useEffect, useState } from "react";
import { getPlaces } from "@/lib/siteApi";
import MapaInteractivo from "../components/MapaInteractivo";
import BackButton from "@/components/layout/BackButton";

export default function Mapa() {
  const [places, setPlaces] = useState([]);

  useEffect(() => {
    getPlaces().then(setPlaces).catch(() => {});
  }, []);

  return (
    <div>
      <div className="mx-auto max-w-6xl px-4 pt-8">
        <BackButton fallback="/" />
      </div>
      <MapaInteractivo places={places} />
    </div>
  );
}
