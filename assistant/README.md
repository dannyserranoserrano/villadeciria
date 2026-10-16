# villaDeCiriaPRO — Asistente IA de Villa de Ciria

Este repositorio contiene **solo el asistente IA (chatbot) de la Villa de Ciria**,
en Python. Responde preguntas sobre el pueblo con RAG: **Ollama** (embeddings)
+ **Qdrant** (búsqueda vectorial) + un **LLM** (por defecto Google AI Studio) y
**n8n** como alternativa.

> La web informativa/turística que antes vivía aquí (`index.html`, `css/`, `js/`,
> `assets/`) se ha **eliminado**: ahora es el repositorio
> [`VilladeciriaWeb`](../VilladeciriaWeb), que consume este asistente en
> `https://villadeciria.com/api/chat`.

## Contenido

| Ruta | Qué es |
| --- | --- |
| `api/chat_api.py` | Servidor HTTP del asistente (por defecto `127.0.0.1:8099`). |
| `api/ingest_knowledge.py` | Ingesta de conocimiento a Qdrant. |
| `api/qdrant_admin.py` | CLI de administración de Qdrant. |
| `data/datos.json` | Fuente de respaldo de la ingesta (la principal es Supabase). |
| `deploy/deploy-ai.sh` | Copia el asistente al servidor y reinicia `chat-api`. |
| `docs/` | Reglas del asistente, fuentes externas e ingesta. |

## Despliegue

```bash
./deploy/deploy-ai.sh   # copia chat_api.py + ingest_knowledge.py y reinicia chat-api
```

Corre como servicio systemd **`chat-api`** en `127.0.0.1:8099`; Apache lo expone en
`/api/chat`. Requiere Ollama (`localhost:11434`) y Qdrant (`localhost:6333`).

## Ingesta de conocimiento

Fuente principal: **Supabase** (tablas `site_*` de VilladeciriaWeb). Respaldo:
`data/datos.json`. Fuentes externas: `docs/FUENTES_EXTERNAS.md`.

```bash
python3 api/ingest_knowledge.py --recreate   # recrear la colección desde cero
python3 api/ingest_knowledge.py --dry-run    # ver qué se ingeriría
python3 api/qdrant_admin.py stats            # estado de Qdrant
python3 api/qdrant_admin.py search "texto"   # búsqueda semántica
```

## Configuración (variables de entorno)

`OLLAMA_URL`, `QDRANT_URL`, `CHAT_HOST`, `CHAT_PORT`; proveedor LLM
`LLM_API_URL` / `LLM_API_KEY` / `LLM_MODEL` (acepta también `ZEN_*`);
CAPTCHA y sesión: `TURNSTILE_SECRET_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`.

Ver [`UBICACION.md`](UBICACION.md) y [`docs/`](docs/) para más detalle.
