import { useEffect, useState } from "react";
import { logChatQuestion } from "@/lib/siteApi";
import { useAuth } from "@/lib/authContext";
import { supabase } from "@/lib/supabase";
import Turnstile, { turnstileEnabled } from "@/components/site/Turnstile";

const WELCOME =
  "¡Hola! Soy el asistente virtual de Villa de Ciria. Pregúntame sobre historia, rutas, gastronomía, monumentos o fiestas del pueblo.";

// Error específico para no caer al respaldo de n8n cuando es el captcha.
class CaptchaError extends Error {}

export default function ChatWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([{ role: "bot", text: WELCOME }]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [captchaToken, setCaptchaToken] = useState(null);
  const [captchaNonce, setCaptchaNonce] = useState(0);

  // Permite abrir el asistente desde cualquier parte de la web (navbar, enlaces...).
  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener("open-ai-assistant", handler);
    return () => window.removeEventListener("open-ai-assistant", handler);
  }, []);

  const addBot = (text) => setMessages((m) => [...m, { role: "bot", text }]);

  const send = async (e) => {
    e.preventDefault();
    const pregunta = input.trim();
    if (!pregunta || typing) return;
    if (!user && turnstileEnabled && !captchaToken) {
      addBot("Antes de continuar, completa la verificación de seguridad.");
      return;
    }
    setMessages((m) => [...m, { role: "user", text: pregunta }]);
    setInput("");
    setTyping(true);
    // Registro de la pregunta (para saber qué se pide más); no bloquea.
    logChatQuestion(pregunta).catch(() => {});
    const headers = { "Content-Type": "application/json" };
    if (user) {
      const { data } = await supabase.auth.getSession();
      if (data.session?.access_token) headers.Authorization = `Bearer ${data.session.access_token}`;
    }
    const body = JSON.stringify({ pregunta, ...(captchaToken ? { captchaToken } : {}) });
    try {
      const res = await fetch("/api/chat", { method: "POST", headers, body });
      if (res.status === 403) throw new CaptchaError();
      if (!res.ok) throw new Error("chat");
      const data = await res.json();
      if (!data.respuesta) throw new Error("sin respuesta");
      addBot(data.respuesta);
    } catch (err) {
      if (err instanceof CaptchaError) {
        addBot("La verificación de seguridad falló o caducó. Vuelve a intentarlo.");
      } else {
        try {
          // Respaldo vía el servidor (el webhook de n8n ya no es público).
          const res2 = await fetch("/api/media/chat-n8n", { method: "POST", headers, body });
          const data2 = await res2.json();
          addBot(data2.respuesta || "No he podido responder.");
        } catch {
          addBot("Ahora mismo no puedo responder. Inténtalo más tarde.");
        }
      }
    } finally {
      setTyping(false);
      setCaptchaToken(null);
      setCaptchaNonce((n) => n + 1);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen((v) => !v)}
        data-testid="chat-toggle"
        className="fixed bottom-6 right-6 z-[1000] flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-2xl hover:bg-primary-dark"
        aria-label="Asistente"
      >
        <i className={open ? "ri-close-line text-2xl" : "ri-chat-3-line text-2xl"} />
      </button>

      {open && (
        <div className="fixed bottom-24 right-6 z-[1000] flex h-[480px] w-80 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-800 sm:w-96">
          <div className="flex items-center gap-2 bg-primary px-4 py-3 text-white">
            <i className="ri-robot-line text-xl" />
            <span className="font-semibold">Asistente de Ciria</span>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto bg-gray-50 p-4 dark:bg-gray-900">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  data-testid="chat-message"
                  data-role={m.role}
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                    m.role === "user" ? "rounded-br-none bg-primary text-white" : "rounded-tl-none bg-white text-gray-700 dark:bg-gray-700 dark:text-gray-200"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {typing && <div className="text-xs text-gray-400 dark:text-gray-500">Escribiendo…</div>}
          </div>
          {!user && turnstileEnabled && (
            <div className="border-t border-gray-200 bg-white px-3 pt-3 dark:border-gray-700 dark:bg-gray-800">
              <Turnstile onVerify={setCaptchaToken} resetKey={captchaNonce} />
            </div>
          )}
          <form onSubmit={send} className="flex gap-2 border-t border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              data-testid="chat-input"
              placeholder="Escribe tu pregunta..."
              className="flex-1 rounded-xl border border-gray-300 px-4 py-2.5 text-sm focus:border-primary focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
            />
            <button type="submit" data-testid="chat-send" className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white disabled:opacity-50" disabled={typing}>
              <i className="ri-send-plane-fill" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
