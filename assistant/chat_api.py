#!/usr/bin/env python3
import json, os, re, time, threading
from http.server import HTTPServer, BaseHTTPRequestHandler
import requests

OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://localhost:11434")
QDRANT_URL = os.environ.get("QDRANT_URL", "http://localhost:6333")
COLLECTION = "villadeciria"
EMBED_MODEL = "nomic-embed-text"
# Proveedor del LLM (OpenAI-compatible). Por defecto, Google AI Studio (Gemini).
# Antes era Zen; para volver a Zen: LLM_API_URL=https://opencode.ai/zen/v1/chat/completions
LLM_API_URL = os.environ.get("LLM_API_URL", "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions")
# La clave se lee del entorno (nunca hardcodeada). Acepta LLM_API_KEY o ZEN_API_KEY.
LLM_API_KEY = os.environ.get("LLM_API_KEY") or os.environ.get("ZEN_API_KEY", "")
LLM_MODEL = os.environ.get("LLM_MODEL") or os.environ.get("ZEN_MODEL", "gemini-flash-lite-latest")
PORT = int(os.environ.get("CHAT_PORT", "8099"))
HOST = os.environ.get("CHAT_HOST", "127.0.0.1")
SCORE_THRESHOLD = float(os.environ.get("CHAT_SCORE_THRESHOLD", "0.35"))
TOP_K = int(os.environ.get("CHAT_TOP_K", "6"))

# CAPTCHA (Cloudflare Turnstile) y verificación de sesión de Supabase.
TURNSTILE_SECRET_KEY = os.environ.get("TURNSTILE_SECRET_KEY", "")
SUPABASE_URL = os.environ.get("SUPABASE_URL", "").rstrip("/")
SUPABASE_ANON_KEY = os.environ.get("SUPABASE_ANON_KEY", "")

_http = requests.Session()


def _verify_turnstile(token, ip):
    """Valida el token de Turnstile. Si no hay clave configurada, no exige nada."""
    if not TURNSTILE_SECRET_KEY:
        return True
    if not token:
        return False
    try:
        r = _http.post(
            "https://challenges.cloudflare.com/turnstile/v0/siteverify",
            data={"secret": TURNSTILE_SECRET_KEY, "response": token, "remoteip": ip},
            timeout=10,
        ).json()
        return bool(r.get("success"))
    except Exception:
        return False


def _valid_session(auth_header):
    """True si la cabecera Authorization trae un token de Supabase válido."""
    if not (auth_header and SUPABASE_URL and SUPABASE_ANON_KEY):
        return False
    token = auth_header.split(" ", 1)[1] if auth_header.lower().startswith("bearer ") else auth_header
    try:
        r = _http.get(
            f"{SUPABASE_URL}/auth/v1/user",
            headers={"apikey": SUPABASE_ANON_KEY, "Authorization": f"Bearer {token}"},
            timeout=10,
        )
        return r.status_code == 200
    except Exception:
        return False

RATE_LIMIT = 20
RATE_WINDOW = 60
_rate_store = {}
_rate_lock = threading.Lock()


def _check_rate(ip):
    now = time.time()
    with _rate_lock:
        window = [t for t in _rate_store.get(ip, []) if now - t < RATE_WINDOW]
        if len(window) >= RATE_LIMIT:
            return False
        window.append(now)
        _rate_store[ip] = window
    return True


SYSTEM_PROMPT = """Eres el asistente turístico de Villa de Ciria, un pueblo de la provincia de Soria (Castilla y León, España). Respondes SIEMPRE en español, de forma cercana, breve y práctica (1 a 4 frases), como un guía local.

Reglas:
- Escribe en TEXTO PLANO: prohibido usar markdown, asteriscos, almohadillas, backticks o guiones de lista.
- Usa SOLO la información del "Contexto". No añadas datos que no aparezcan en él (ni horarios, ni teléfonos, ni servicios).
- Si el contexto no contiene el dato, dilo con naturalidad y sugiere sobre qué temas sí puedes ayudar (historia, rutas, gastronomía, monumentos, servicios, fiestas, eventos).
- No menciones el contexto ni tu funcionamiento interno.

Contexto:
{contexto}"""


def clean_answer(text):
    """Elimina markdown y caracteres extraños de la respuesta."""
    if not text:
        return ""
    text = text.replace("**", "").replace("##", "").replace("###", "")
    text = text.replace("*", "").replace("`", "")
    text = re.sub(r"[\u3000-\u9fff\uac00-\ud7af\u0400-\u04ff]+", "", text)  # CJK/cirílico
    text = re.sub(r"[^\S\n]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


class ChatHandler(BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.end_headers()

    def do_GET(self):
        # Health check: el panel de la web comprueba que el asistente responde.
        self._respond(200, {"ok": True, "service": "chat-api"})

    def do_POST(self):
        client_ip = self.client_address[0]
        if not _check_rate(client_ip):
            self._respond(429, {"error": "Demasiadas solicitudes. Intenta de nuevo en 60 segundos."})
            return

        length = int(self.headers.get("Content-Length", 0))
        try:
            data = json.loads(self.rfile.read(length) or b"{}")
        except json.JSONDecodeError:
            self._respond(400, {"error": "JSON no válido"})
            return
        question = (data.get("pregunta") or "").strip()
        if not question:
            self._respond(400, {"error": "Campo 'pregunta' requerido"})
            return

        # Captcha para quien no ha iniciado sesión (si hay clave configurada).
        if TURNSTILE_SECRET_KEY and not _valid_session(self.headers.get("Authorization")):
            if not _verify_turnstile(data.get("captchaToken"), client_ip):
                self._respond(403, {"error": "Verificación de seguridad requerida."})
                return

        try:
            emb = _http.post(f"{OLLAMA_URL}/api/embeddings",
                             json={"model": EMBED_MODEL, "prompt": f"search_query: {question}"}, timeout=30).json()["embedding"]

            search = _http.post(
                f"{QDRANT_URL}/collections/{COLLECTION}/points/search",
                json={"vector": emb, "limit": TOP_K, "with_payload": True, "score_threshold": SCORE_THRESHOLD},
                timeout=15,
            ).json().get("result", [])

            context_parts, sources = [], []
            for r in search:
                p = r.get("payload", {})
                text = (p.get("text") or "").strip()
                if not text:
                    continue
                src = p.get("source", "")
                context_parts.append(f"[{src}] {text}")
                if src and src not in sources:
                    sources.append(src)

            contexto = "\n\n".join(context_parts) if context_parts else "(no hay contexto relevante)"
            system_msg = SYSTEM_PROMPT.format(contexto=contexto)

            answer = clean_answer(self._generate(system_msg, question))
            self._respond(200, {"respuesta": answer, "fuentes": sources[:3]})

        except Exception as e:
            self._respond(500, {"error": str(e)})

    def _generate(self, system_msg, question):
        """Llama al modelo con un reintento; si falla, devuelve un mensaje de respaldo."""
        payload = {
            "model": LLM_MODEL,
            "temperature": 0.2,
            "max_tokens": 350,
            "messages": [
                {"role": "system", "content": system_msg},
                {"role": "user", "content": question},
            ],
        }
        for _ in range(2):
            try:
                r = _http.post(
                    LLM_API_URL, json=payload,
                    headers={"Authorization": f"Bearer {LLM_API_KEY}"}, timeout=40,
                ).json()
                content = r["choices"][0]["message"]["content"]
                if content:
                    return content
            except Exception:
                pass
        return "Ahora mismo no puedo darte una respuesta fiable. Inténtalo de nuevo en unos segundos."

    def _respond(self, status, data):
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(json.dumps(data, ensure_ascii=False).encode())

    def log_message(self, fmt, *args):
        print(f"[Chat API] {fmt % args}")


if __name__ == "__main__":
    server = HTTPServer((HOST, PORT), ChatHandler)
    print(f"Chat API corriendo en http://{HOST}:{PORT} (modelo {LLM_MODEL})")
    server.serve_forever()
