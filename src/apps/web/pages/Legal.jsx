import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getLegal } from "@/lib/siteApi";
import { LEGAL_EXTRA } from "../legalTexts";
import BackButton from "@/components/layout/BackButton";

export default function Legal() {
  const { slug } = useParams();
  const [texts, setTexts] = useState([]);

  useEffect(() => {
    getLegal().then(setTexts).catch(() => {});
  }, []);

  const all = [...texts, ...LEGAL_EXTRA];
  const current = all.find((t) => t.key === slug) || all[0];

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:py-12">
      <BackButton />
      <h1 className="font-pacifico text-4xl">{current?.title || "Información legal"}</h1>
      <div className="mt-6 whitespace-pre-line text-gray-700 dark:text-gray-300">{current?.description}</div>
    </div>
  );
}
