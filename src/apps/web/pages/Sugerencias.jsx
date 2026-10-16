import SuggestionBox from "@/components/site/SuggestionBox";
import BackButton from "@/components/layout/BackButton";

export default function Sugerencias() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:py-12">
      <BackButton />
      <h1 className="font-pacifico text-4xl">Sugerencias</h1>
      <p className="mt-2 mb-6 text-gray-600 dark:text-gray-500">
        Tu opinión ayuda a mejorar la web del pueblo. Cuéntanos qué te gustaría, qué no funciona o qué
        se te ocurre para que sea más útil para todos.
      </p>
      <SuggestionBox />
    </div>
  );
}
