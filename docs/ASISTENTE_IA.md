# Asistente IA

Chat del pueblo con **RAG** (recuperación aumentada): responde sobre historia,
rutas, gastronomía, servicios, fiestas… usando el contenido real de la web.

## Arquitectura

```
Usuario → widget (/api/chat  ó  /api/chat-n8n)
   │
   ├─ /api/chat  (chat_api.py, :8099)   ← PRINCIPAL
   │     1) embedding (Ollama nomic-embed-text)
   │     2) búsqueda en Qdrant (colección "villadeciria", umbral 0.35, top 6)
   │     3) prompt + LLM (Google AI Studio, gemini-flash-lite-latest) con reintento
   │     4) respuesta en texto plano (sin markdown)
   │
   └─ /api/chat-n8n (n8n webhook :5678) ← RESPALDO
         Workflow "Chat Villa de Ciria" (nodo Code autocontenido)
```

El widget (`src/components/site/ChatWidget.jsx`) intenta **`/api/chat`** y, si
falla, **`/api/chat-n8n`**.

## Componentes

| Servicio | Puerto | Notas |
|---|---|---|
| Ollama | 11434 | `nomic-embed-text` (embeddings 768d) |
| Qdrant | 6333 | colección `villadeciria` |
| n8n | 5678 | workflow de respaldo |
| chat_api.py | 8099 | servicio Python (systemd `chat-api`) |

## Ingesta de conocimiento

`api/ingest_knowledge.py` (repo `villaDeCiriaPRO`):
- Lee el contenido **de Supabase** (`site_*`) — se mantiene sincronizado.
- Añade **servicios** estáticos.
- Fuentes externas: scraping **solo de texto limpio** (descarta PDF/binarios y
  fragmentos corruptos).
- Genera embeddings y sube a Qdrant (dedup por id).

```bash
PROJECT_DIR=/ruta/al/proyecto python3 api/ingest_knowledge.py --recreate --no-sources
```

> Histórico: hubo una ingesta defectuosa que metió **70.581 vectores basura**
> (PDFs tratados como texto). Se reconstruyó a ~50 vectores limpios.

## Modelo

- **Google AI Studio (Gemini)** vía su endpoint **OpenAI-compatible**:
  `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`,
  modelo **`gemini-flash-lite-latest`** (capa gratuita, buena calidad en español).
- Clave en variable de entorno **`LLM_API_KEY`** (servicio `chat-api`); el
  proveedor es configurable con **`LLM_API_URL`** y **`LLM_MODEL`** (con respaldo
  a `ZEN_*`).
- Ajustes: `temperature 0.2`, `max_tokens 350`, reintento + mensaje de respaldo.
- Alternativa local: `qwen2.5:14b` (mejor calidad) pero **~200 s sin GPU** →
  descartado para producción.

> Histórico: se usó **OpenCode Zen** (`space-bunny-free`). Sus modelos gratuitos
> **solo funcionan dentro del cliente OpenCode** (`FreeTierError` al llamarlos
> desde una integración), por eso se cambió a Google AI Studio. Para volver a
> Zen: `LLM_API_URL=https://opencode.ai/zen/v1/chat/completions`.

## n8n (respaldo)

- Editor: `https://n8n.villadeciria.com` (requiere login).
- Workflow: **Chat Villa de Ciria - DeepSeek** (`CYh7U8T7M6MTrUO6`), nodo Code
  con el prompt y la llamada al LLM.
- **Reparación aplicada**: el contenedor fallaba por permisos del volumen
  (`/home/chronosdrift01/n8n/data` de `usbmux:lxd`, contenedor como `node`). Se
  recreó con `--group-add 101` (lxd) y `N8N_ENFORCE_SETTINGS_FILE_PERMISSIONS=false`.
  Además se cambió el modelo `deepseek-v4-flash-free` (inexistente) por
  `space-bunny-free` y se añadió la regla de texto plano.

## Diagnóstico

```bash
curl -s http://localhost:11434/api/tags                     # modelos Ollama
curl -s http://localhost:6333/collections/villadeciria      # puntos Qdrant
curl -s -X POST http://localhost:8099/ -H 'Content-Type: application/json' -d '{"pregunta":"hola"}'
curl -s -X POST http://localhost:5678/webhook/villa-chat -H 'Content-Type: application/json' -d '{"pregunta":"hola"}'
systemctl status chat-api
docker logs n8n_local --tail 30
```

Smoke: `npm run smoke` (comprueba `ia:n8n` e `ia:fallback`).
