import { Link } from "react-router-dom";

/**
 * Aviso destacado para dejar claro que la web no gestiona dinero y que los
 * pagos/acuerdos se hacen directamente entre las personas.
 */
export default function LegalNotice({ to = "/legal/loteria", children }) {
  return (
    <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700/60 dark:bg-amber-900/30 dark:text-amber-200">
      <p className="flex items-start gap-2">
        <i className="ri-information-line mt-0.5 text-lg" />
        <span>
          {children}
          {to && (
            <>
              {" "}
              <Link to={to} className="font-medium underline">
                Aviso legal
              </Link>
              .
            </>
          )}
        </span>
      </p>
    </div>
  );
}
