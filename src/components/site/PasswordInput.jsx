import { useState } from "react";

/**
 * Campo de contraseña con revelado al mantener pulsado el icono del ojo:
 * se muestra mientras se mantiene pulsado y vuelve a ocultarse al soltar.
 */
export default function PasswordInput({ className = "input", ...props }) {
  const [show, setShow] = useState(false);
  const reveal = () => setShow(true);
  const hide = () => setShow(false);

  return (
    <div className="relative">
      <input {...props} type={show ? "text" : "password"} className={`${className} pr-10`} />
      <button
        type="button"
        tabIndex={-1}
        data-testid="password-toggle"
        aria-label={show ? "Ocultar contraseña" : "Mantén pulsado para ver la contraseña"}
        title="Mantén pulsado para ver la contraseña"
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-gray-400 transition-colors hover:text-primary"
        onMouseDown={reveal}
        onMouseUp={hide}
        onMouseLeave={hide}
        onBlur={hide}
        onTouchStart={reveal}
        onTouchEnd={hide}
        onTouchCancel={hide}
      >
        <i className={show ? "ri-eye-off-line" : "ri-eye-line"} />
      </button>
    </div>
  );
}
