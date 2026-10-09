#!/usr/bin/env python3
import json, os, time, threading
from http.server import HTTPServer, BaseHTTPRequestHandler
import requests

OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://localhost:11434")
QDRANT_URL = os.environ.get("QDRANT_URL", "http://localhost:6333")
COLLECTION = "villadeciria"
EMBED_MODEL = "nomic-embed-text"
ZEN_API_URL = "https://opencode.ai/zen/v1/chat/completions"
# Clave de API de OpenCode Zen. Se lee del entorno (nunca hardcodear).
# Configúrala en el servicio (systemd) o exportándola antes de arrancar:
#   export ZEN_API_KEY="sk-..."
ZEN_API_KEY = os.environ.get("ZEN_API_KEY", "")
ZEN_MODEL = os.environ.get("ZEN_MODEL", "space-bunny-free")
PORT = int(os.environ.get("CHAT_PORT", "8099"))

_http = requests.Session()

RATE_LIMIT = 20
RATE_WINDOW = 60
_rate_store = {}
_rate_lock = threading.Lock()

def _check_rate(ip):
    now = time.time()
    with _rate_lock:
        window = _rate_store.get(ip, [])
        window = [t for t in window if now - t < RATE_WINDOW]
        if len(window) >= RATE_LIMIT:
            return False
        window.append(now)
        _rate_store[ip] = window
    return True

SYSTEM_PROMPT = """Eres un asistente turistico experto en Villa de Ciria, un pueblo de la provincia de Soria (Castilla y Leon, Espana). Responde SIEMPRE en espanol, de forma amable, clara y concisa. Usa SOLO la informacion del contexto proporcionado. Si la informacion del contexto NO contiene respuesta a la pregunta, responde exactamente: "No tengo informacion sobre eso en mi base de datos. Preguntame sobre historia, rutas, gastronomia, monumentos, servicios o fiestas de Ciria." NO inventes informacion bajo ningun concepto.

Contexto relevante:
{contexto}"""

class ChatHandler(BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_POST(self):
        client_ip = self.client_address[0]
        if not _check_rate(client_ip):
            self._respond(429, {"error": "Demasiadas solicitudes. Intenta de nuevo en 60 segundos."})
            return

        content_length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(content_length)
        data = json.loads(body)
        question = data.get("pregunta", "")

        if not question:
            self._respond(400, {"error": "Campo 'pregunta' requerido"})
            return

        try:
            emb = _http.post(f"{OLLAMA_URL}/api/embeddings", json={
                "model": EMBED_MODEL, "prompt": question
            }, timeout=30).json()["embedding"]

            search = _http.post(f"{QDRANT_URL}/collections/{COLLECTION}/points/search", json={
                "vector": emb, "limit": 10, "with_payload": True
            }, timeout=10).json()["result"]

            context_parts = []
            sources = []
            for r in search:
                p = r["payload"]
                context_parts.append(f"[{p['source']}] {p['text']}")
                if p["source"] not in sources:
                    sources.append(p["source"])

            contexto = "\n\n".join(context_parts)
            system_msg = SYSTEM_PROMPT.format(contexto=contexto)

            zen_resp = _http.post(ZEN_API_URL, json={
                "model": ZEN_MODEL,
                "messages": [
                    {"role": "system", "content": system_msg},
                    {"role": "user", "content": question}
                ]
            }, headers={
                "Authorization": f"Bearer {ZEN_API_KEY}"
            }, timeout=30).json()

            answer = zen_resp["choices"][0]["message"]["content"]

            self._respond(200, {
                "respuesta": answer,
                "fuentes": sources[:3]
            })

        except Exception as e:
            self._respond(500, {"error": str(e)})

    def _respond(self, status, data):
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(json.dumps(data, ensure_ascii=False).encode())

    def log_message(self, format, *args):
        print(f"[Chat API] {args[0]} {args[1]} {args[2]}")

if __name__ == "__main__":
    server = HTTPServer(("0.0.0.0", PORT), ChatHandler)
    print(f"Chat API corriendo en http://0.0.0.0:{PORT}")
    server.serve_forever()
