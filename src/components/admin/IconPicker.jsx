import { useState } from "react";

export default function IconPicker({ icons, value, onChange, label = "Icono" }) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={label}
        className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
      >
        <i className={`${value || "ri-question-line"} text-xl text-primary`} />
        <span>Elegir icono</span>
        <i className={`${open ? "ri-arrow-up-s-line" : "ri-arrow-down-s-line"} text-gray-400`} />
      </button>
      {open && (
        <div
          role="radiogroup"
          aria-label={label}
          className="mt-2 flex max-h-64 flex-wrap gap-2 overflow-y-auto rounded-lg border border-gray-200 p-2 dark:border-gray-700"
        >
          {icons.map((ic) => (
            <button
              type="button"
              key={ic}
              onClick={() => {
                onChange(ic);
                setOpen(false);
              }}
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
      )}
    </div>
  );
}
