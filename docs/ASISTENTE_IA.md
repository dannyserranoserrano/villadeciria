# Asistente IA

Chat del pueblo con **RAG** (recuperación aumentada): responde sobre historia,
rutas, gastronomía, servicios, fiestas… usando el contenido real de la web.

El código del asistente vive en `assistant/` de **este repositorio** (antes era
un repo aparte, `villaDeCiriaPRO`, ya integrado).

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
| `assistant/chat_api.py` | 8099 | servicio Python (systemd `chat-api`) |

## Ingesta de conocimiento

`assistant/ingest_knowledge.py` (en este mismo repo):
- Lee el contenido **de Supabase** (`site_*` y los **próximos eventos**) — se
  mantiene sincronizado.
- Añade **servicios** estáticos, la **Ayuda** y las **Novedades** de la web (que
  se generan en el build a `assistant/data/help.json`).
- Fuentes externas: scraping **solo de texto limpio** (descarta PDF/binarios y
  fragmentos corruptos). **No recomendadas** (meten ruido): usar `--no-sources`.
- Genera embeddings y sube a Qdrant (dedup por id).

> También se puede lanzar desde el **panel** (Estado del sistema → «Reindexar
> asistente»), que ejecuta la ingesta con `--recreate --no-sources`.

```bash
# Desde la raíz del repo (así carga assistant/.env solo). Requiere Ollama y Qdrant.
python3 assistant/ingest_knowledge.py --recreate      # recrear la colección (limpio)
python3 assistant/ingest_knowledge.py                 # añadir sin borrar
python3 assistant/ingest_knowledge.py --no-sources    # sin scrapear fuentes externas
python3 assistant/ingest_knowledge.py --dry-run       # ver qué se ingeriría

python3 assistant/qdrant_admin.py stats               # nº de vectores
python3 assistant/qdrant_admin.py search "¿qué hay este finde?"
```

> **Recomendado:** usar `--no-sources`. Las **fuentes externas** (web scraping)
> meten mucho texto genérico (menús, avisos…) que **degrada las respuestas**;
> el contenido propio de Supabase (incluidos los **eventos**) es más fiable.
>
> La ingesta embebe los documentos con el prefijo `search_document:` y el chat
> consulta con `search_query:` (nomic-embed-text rinde mejor así): si cambias uno,
> re-ingesta y **reinicia `chat-api`**.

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
- Workflow: **Chat Villa de Ciria** (`CYh7U8T7M6MTrUO6`), nodo Code con el prompt
  y la llamada al LLM.
- Usa **Google AI Studio** (mismo endpoint OpenAI-compatible y modelo
  `gemini-flash-lite-latest`). La clave está en el propio nodo Code del workflow
  (conviene rotarla y, si se puede, usar una credencial/entorno en n8n).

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

## Novedades y ayuda

`assistant/data/help.json` se **genera** con `npm run build` desde
`src/apps/web/helpContent.js` (Ayuda y Novedades) y está gitignored. Tras cambiar
la ayuda o las Novedades, ejecuta `npm run build` y **reindexa el asistente**
(desde `/admin/estado` o `/reindex`) para que sepa lo nuevo.

## Reindexación

La reindexación desde `/admin/estado` genera los embeddings de ~400 chunks y
puede tardar **~25-30 min** en CPU. El límite del servicio se ajusta con
`REINDEX_TIMEOUT_MINUTES` en `media-service/.env` (**45** por defecto). La
reconstrucción (`--recreate`) solo borra la colección de Qdrant cuando ya ha
terminado de generar todos los embeddings, por lo que un corte previo deja el
asistente con el conocimiento anterior, no a medias.
