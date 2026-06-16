# Valores de Ingesta — Base de Conocimiento Vectorial

## Colección Qdrant: `villadeciria`

| Propiedad        | Valor                       |
| ---------------- | --------------------------- |
| Dimensión        | 768                         |
| Distancia        | Cosine                      |
| Modelo Embedding | `nomic-embed-text` (Ollama) |
| Chunk max length | 500 caracteres              |
| API Qdrant       | `http://localhost:6333`     |
| API Ollama       | `http://localhost:11434`    |
| Total vectores   | 281 (junio 2026)            |

---

## Fuentes de datos

### 1. `data/datos.json` — Contenido estructurado del sitio web (5 tipos de fuente)

| source          | Descripción                                     | Metadatos              |
| --------------- | ----------------------------------------------- | ---------------------- |
| `punto_interes` | Puntos de interés del mapa (placeData)          | `{ id, tags[], name }` |
| `historia`      | Sección de historia (infoData.historia)         | `{ section, title }`   |
| `arquitectura`  | Sección de arquitectura (infoData.arquitectura) | `{ section, title }`   |
| `gastronomia`   | Sección de gastronomía (infoData.gastronomia)   | `{ section, title }`   |
| `actividad`     | Actividades y rutas (activityData)              | `{ id, type, name }`   |
| `festividad`    | Festividades y eventos (festData)               | `{ id, type, name }`   |

Cada chunk:

```python
{
  "text": "nombre: descripcion",
  "source": "tipo_fuente",
  "metadata": {"id": ..., "name": ...}
}
```

### 2. Fuentes externas web — 10 URLs scrapeadas

Definidas en `docs/FUENTES_EXTERNAS.md`. Cada URL se scrapea con `HTMLTextExtractor` (limpia scripts, nav, footer). El source se etiqueta como `web:<dominio>` (ej: `web:guiadesoria.es`).

---

## Cómo añadir nuevos valores

### Opción A: Añadir contenido a `data/datos.json`

Editar `data/datos.json` y re-ejecutar la ingesta:

```bash
python3 api/ingest_knowledge.py --recreate
```

#### Añadir un nuevo punto de interés

Añadir a `placeData[]`:

```json
{
  "id": 23,
  "name": "Nombre del Lugar",
  "description": "Descripción para turistas.",
  "icon": "ri-map-pin-line",
  "tags": ["naturaleza", "historia"],
  "coords": "41.618876,-1.966736",
  "image": "assets/images/Categoria/imagen.webp",
  "service_contact": ""
}
```

#### Añadir una nueva actividad

Añadir a `activityData[]`:

```json
{
  "id": 7,
  "name": "Nombre de la Ruta",
  "description": "Descripción de la ruta.",
  "type": "senderismo",
  "difficulty": "media",
  "season": "Primavera / Otoño",
  "image": "assets/images/Categoria/imagen.webp"
}
```

Tipos válidos: `senderismo`, `gastronomia`, `cultura`, `festividades`.

#### Añadir una nueva festividad

Añadir a `festData[]`:

```json
{
  "id": 6,
  "name": "Nombre de la Fiesta",
  "description": "Descripción de la celebración.",
  "type": "festividades",
  "place": "Lugar",
  "date": "Fecha o periodo",
  "image": "assets/images/Categoria/imagen.webp"
}
```

### Opción B: Añadir chunks directamente desde terminal

```bash
python3 api/qdrant_admin.py add "nombre_fuente" "Texto del contenido a insertar"
```

### Opción C: Subir archivos PDF (pendiente de implementar)

Colocar PDFs en `assets/guias/` y añadir la lectura en `ingest_knowledge.py`.

---

## Ejecutar ingesta

```bash
# Desde /var/www/villadeciria.com/

# Ingesta completa (añade sin borrar)
python3 api/ingest_knowledge.py

# Recrear colección desde cero
python3 api/ingest_knowledge.py --recreate

# Solo ver qué se ingeriría (sin ejecutar)
python3 api/ingest_knowledge.py --dry-run

# Sin fuentes externas
python3 api/ingest_knowledge.py --no-sources

# Ver estadísticas
python3 api/qdrant_admin.py stats

# Buscar en la base vectorial
python3 api/qdrant_admin.py search "texto de búsqueda"

# Listar todos los documentos
python3 api/qdrant_admin.py list
```

## Chat API Python (fallback)

El script `api/chat_api.py` corre en `http://localhost:8099` y replica la misma lógica RAG (Ollama → Qdrant → DeepSeek AI). Usado como fallback si n8n no responde.

### Parámetros configurables via env vars

| Variable     | Default                  | Descripción         |
| ------------ | ------------------------ | ------------------- |
| `OLLAMA_URL` | `http://localhost:11434` | URL de Ollama       |
| `QDRANT_URL` | `http://localhost:6333`  | URL de Qdrant       |
| `CHAT_PORT`  | `8099`                   | Puerto del servidor |
