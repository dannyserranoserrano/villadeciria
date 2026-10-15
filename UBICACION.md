# Dónde está esto y qué hay aquí

Este repositorio alberga el **asistente IA (chatbot) de la Villa de Ciria**, en
**Python**. Responde preguntas sobre el pueblo usando RAG: **Ollama**
(embeddings) + **Qdrant** (búsqueda vectorial) + **n8n** (respaldo).

- **Repositorio**: https://github.com/villadeciria-bot/villaDeCiriaPRO

## Qué contiene esta carpeta

- `api/chat_api.py` — servidor HTTP del asistente (puerto `8099`).
- `api/ingest_knowledge.py` — ingesta de contenido a Qdrant.
- `api/qdrant_admin.py` — utilidades de administración de Qdrant.
- `deploy/` — scripts de despliegue (`deploy-ai.sh`, `deploy-auth.sh`).

> El resto (sitio estático en `index.html`, `css/`, `js/`, `assets/`) es la
> **versión anterior** de la web, ya sustituida por el proyecto
> [`VilladeciriaWeb`](../VilladeciriaWeb). Lo que sigue **en uso es `api/`**.

## Dónde está desplegado

| Qué | Dónde | URL |
| --- | --- | --- |
| Asistente (systemd `chat-api`) | `/var/www/villadeciria.com/api/` — escucha en `127.0.0.1:8099` | https://villadeciria.com/api/chat |
| Ingesta de conocimiento | ejecución manual / programada | — |

### Desplegar

```bash
./deploy/deploy-ai.sh   # copia chat_api.py + ingest_knowledge.py y reinicia chat-api
```

> La web vive en otro repo: [`VilladeciriaWeb`](../VilladeciriaWeb)
> → https://www.villadeciria.com
