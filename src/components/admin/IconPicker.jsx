export default function IconPicker({ icons, value, onChange, label = "Icono" }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
      {icons.map((ic) => (
        <button
          type="button"
          key={ic}
          onClick={() => onChange(ic)}
          aria-label={ic}
          aria-pressed={value === ic}
          className={`flex h-10 w-10 items-center justify-center rounded-lg border text-xl transition-colors ${
            value === ic
              ? "border-primary bg-primary/10 text-primary-dark"
              : "border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-400 dark:hover:bg-gray-700"
          }`}
        >
          <i className={ic} />
        </button>
      ))}
    </div>
  );
}
