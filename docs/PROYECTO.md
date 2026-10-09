# Villa de Ciria — Documentación del Proyecto

Web informativa y turística de Ciria (Soria). SPA estática con HTML, Tailwind CSS y JavaScript vanilla. Incluye chat con IA (RAG) usando n8n + Qdrant + Ollama + DeepSeek AI.

---

## 1. Arquitectura General

| Aspecto | Descripción |
|---------|-------------|
| **Tipo** | Single Page Application (anclas `#seccion`) |
| **Servido** | Apache 2.4 HTTPS — estático (sin backend, sin SSR) |
| **Idioma** | Español |
| **Dominio** | `https://www.villadeciria.com` (aliases: `villadeciria.com`, `.es`) |
| **SEO** | JSON-LD (Schema.org), OG/Twitter cards, sitemap.xml, robots.txt |
| **Analítica** | Matomo v5.x auto-alojado en `/matomo/` |
| **Chat IA** | Widget JS → `/api/chat-n8n` (n8n webhook) → fallback `/api/chat` (Python) |
| **Base vectorial** | Qdrant + Ollama + DeepSeek AI (OpenCode Zen) |

### Stack técnico

- HTML5 semántico (`index.html` — 710 líneas)
- Tailwind CSS 3.4.16 + CSS vanilla (`css/style.css` — 173 líneas)
- JavaScript vanilla (`js/script.js` — 813 líneas)
- Fuentes: Pacifico (títulos), Montserrat (cuerpo) — Google Fonts
- Iconos: Remixicon 4.5.0 (CDN)
- Datos: `data/datos.json` (fetch en cliente)

---

## 2. Estructura de Archivos

```
/
├── index.html                # Página única (710 líneas)
├── css/
│   ├── style.css             # Estilos personalizados (173 líneas)
│   ├── tailwind-input.css    # Entrada Tailwind (build local)
│   └── tailwind-output.css   # Salida Tailwind minificada
├── js/
│   └── script.js             # Toda la lógica JS (813 líneas)
├── data/
│   └── datos.json            # Contenido dinámico: POIs, galería, actividades, etc.
├── api/
│   ├── chat_api.py           # API Python chat (fallback, puerto 8099)
│   ├── ingest_knowledge.py   # Script de ingesta a Qdrant
│   └── qdrant_admin.py       # CLI administración Qdrant
├── docs/
│   ├── PROYECTO.md           # Este archivo
│   ├── FUENTES_EXTERNAS.md   # Fuentes web para ingesta vectorial
│   └── INGESTA_VALORES.md    # Documentación de la base de conocimiento
├── assets/
│   └── images/               # Subcarpetas por categoría
├── package.json
├── tailwind.config.js
├── postcss.config.js
├── site.webmanifest
├── sitemap.xml
└── robots.txt
```

---

## 3. Sistema de Diseño

### 3.1 Colores

| Token | Hex | Uso |
|-------|-----|-----|
| `primary` | `#2563eb` (blue-600) | Botones, iconos, enlaces, hover |
| `bg-primary/10` | `rgba(37,99,235,0.1)` | Fondos iconos en cards |
| `text-gray-700` | `#374151` | Cuerpo de texto |
| `bg-gray-50` | `#f9fafb` | Fondos de secciones alternas |
| `bg-gray-900` | `#111827` | Footer, navbar |
| `gallery-overlay` | `rgba(0,0,0,0.7)` | Overlay hover en galería |

### 3.2 Tipografía

- **Cuerpo:** `Montserrat`, 18px base (16px móvil)
- **Títulos/logo:** `Pacifico`
- **Tamaños:** `h2` = 2.25rem, `h3` = 1.5rem; en móvil: `h2` = 1.75rem

### 3.3 Bordes y sombras

- `rounded-button`: 0.5rem — todos los botones
- `rounded-lg`: 0.5rem — cards, modales, imágenes
- `shadow-md` → cards, `shadow-lg` → hover, `shadow-xl` → modales

### 3.4 Transiciones

```css
transition-colors, transition-shadow, transition-opacity, transition-transform
transition-all 0.3s ease  /* activity-card */
transform 0.5s ease-in-out /* carrusel */
```

---

## 4. Componentes y Secciones

### 4.1 Hero / Header

- Full viewport (`height: 100vh`)
- Background: `linear-gradient(rgba(0,0,0,0.45), rgba(0,0,0,0.45)), url('/assets/images/Castillo/DJI_0846.webp')`
- Navbar fixed: `rgba(17,24,39,0.85)` + `backdrop-filter: blur(8px)`
- Menú desktop `hidden md:flex`, menú mobile toggle
- CTA "Explorar Ahora" → `welcomeModal`

### 4.2 Carrusel de Destacados (`#destacados`)

- Slides dinámicos desde `datos.json.placeData[].featured`
- Flex carrusel con `transform: translateX(-index * 100%)`
- Auto-avance cada 7s (se pausa al abrir modal imagen)
- Navegación: flechas prev/next + dots indicadores

### 4.3 Galería Multimedia (`#galeria`)

- 3 categorías: Calles, Paisajes, Festividades
- Festividades con sub-galerías anidadas (Semana Santa, Agosto)
- Modal de thumbnails 180x135px
- Todas las imágenes clickeables → `imageFullModal`

### 4.4 Mapa Interactivo (`#mapa`)

- Lista dinámica de POIs desde `datos.json.placeData[]` con coordenadas
- Iframe Google Maps embebido
- Toggle 360°: cambia a Street View, oculta columna
- Click en POI → centra mapa + `mapPopup`

### 4.5 Información de la Villa (`#informacion`)

- 3 cards: Historia, Arquitectura, Gastronomía
- Modal con título + imagen + texto (`plainToHTML`)

### 4.6 Servicios (`#servicios`)

- 3 cards hardcodeadas: Centro de Salud, Farmacias, Otros Servicios
- Incluye enlaces tel:, direcciones, horarios

### 4.7 Actividades (`#actividades`)

- Cards dinámicas desde `datos.json.activityData[]` + `festData[]`
- 4 categorías: Senderismo, Gastronomía, Cultura, Festividades
- Filtro por categoría con botones
- Modal de detalle con `activityModal`

### 4.8 Footer

- Grid 3 columnas: logo+redes, enlaces rápidos, contacto
- Enlaces legales → `legalModal` desde `datos.json.legalTexts`

### 4.9 Chat IA (widget flotante)

- Botón flotante abajo-derecha → `chatModal`
- Mensajes de usuario y bot con burbujas
- Indicador de escritura (tres puntos animados)
- Envío: `POST /api/chat-n8n` (n8n webhook), fallback `POST /api/chat` (Python)
- Respuesta: `{ respuesta: string, fuentes: string[] }`

### 4.10 Clima (widget)

- Widget en hero con datos de Open-Meteo API
- Temperatura, sensación térmica, viento, código meteorológico WMO
- Iconos Remixicon dinámicos según el tiempo

---

## 5. Modelo de Datos (`data/datos.json`)

### `placeData[]` — Puntos de interés

```json
{
  "id": 1, "name": "", "description": "",
  "icon": "ri-...", "tags": [], "coords": "lat,lng",
  "image": "assets/images/...", "service_contact": "",
  "featured": true
}
```

### `galleryData{}` — Galerías multimedia

```json
{ "calles": { "title": "", "images": ["ruta1", ...] },
  "festividades": { "title": "", "groups": [{ "title": "", "images": [...] }] } }
```

### `infoData{}` — Información textual

```json
{ "historia": { "title": "", "image": "", "description": "texto" } }
```

### `activityData[]` — Actividades y rutas

```json
{ "id": 1, "name": "", "description": "", "type": "senderismo",
  "difficulty": "media", "season": "Todo el año", "image": "" }
```

### `festData[]` — Festividades

```json
{ "id": 1, "name": "", "description": "", "place": "", "date": "",
  "type": "festividades", "image": "" }
```

### `legalTexts{}` — Textos legales

```json
{ "privacidad": { "title": "", "description": "texto plano" } }
```

---

## 6. JavaScript — Funciones Clave

| Función | Propósito |
|---------|-----------|
| `sanitizeHTML(str)` | Escapa caracteres HTML |
| `plainToHTML(text)` | Convierte texto plano a DOM (soporta listas) |
| `thumbnailPath(src)` | Convierte asset a thumbnail |
| `createImgElement(...)` | Imagen clickeable con thumbnail |
| `openImageModal(...)` | Modal imagen completa con navegación prev/next |
| `filterActivities(category)` | Filtra cards por categoría |
| `openFestividadesGalleryModal()` | Modal de grupos de festividades |
| `addMessage(text, type)` | Añade burbuja al chat |
| `escapeHtml(str)` | Escape HTML para chat |
| `smoothScrollTo(elementId)` | Scroll suave a sección |
| `(function(){...})()` | IIFE del widget meteorológico (Open-Meteo) |

### Event Listeners principales

- `DOMContentLoaded` (x2): carga datos, carrusel, menú mobile
- Delegación: `.open-activity-modal`, `.open-gallery-modal`, `#interestColumn li[data-coords]`
- Formulario chat: `chatForm.onsubmit` → fetch a `/api/chat-n8n`
- Filtro actividades: `activityFilters.onclick`
- Botón 360°: `toggle360.onclick`

---

## 7. Chat IA — Arquitectura Backend

```
POST /api/chat-n8n  (Apache proxy → localhost:5678/webhook/villa-chat)
         │
         ▼
┌─ n8n Workflow "Chat Villa de Ciria - DeepSeek" ──────────────┐
│                                                                │
│  Webhook → Ollama Embedding → Parse Embedding → Chat con      │
│  (POST)    (HTTP Request)      (Code node)    DeepSeek (Code) │
│                                                ┌──────────────┤
│                                                │ Ollama embed │
│                                                │ Qdrant search│
│                                                │ DeepSeek AI  │
│                                                └──────────────┤
│                                     devuelve {respuesta,fuentes}│
└────────────────────────────────────────────────────────────────┘
```

### Flujo detallado

1. Usuario escribe → `POST /api/chat-n8n` con `{"pregunta": "..."}`
2. Apache proxy → `http://localhost:5678/webhook/villa-chat`
3. **n8n Webhook** recibe `{"pregunta": "..."}` (en n8n v2: `$json.body.pregunta`)
4. **Ollama Embedding**: genera embedding con `nomic-embed-text`
5. **Parse Embedding**: extrae `body.embedding` como vector
6. **Chat con DeepSeek** (autocontenido):
   - Obtiene `pregunta` desde Webhook (`$json.body.pregunta`)
   - Genera embedding (Ollama `localhost:11434`)
   - Busca en Qdrant (`localhost:6333`, colección `villadeciria`)
   - Construye prompt con contexto
   - Llama a DeepSeek AI (OpenCode Zen)
7. Devuelve `{"respuesta": "...", "fuentes": ["source1", ...]}`

### Fallback Python (`api/chat_api.py`)

Si n8n no responde (>5s timeout), JS llama a `POST /api/chat` (puerto 8099).
Misma lógica: Ollama → Qdrant → DeepSeek AI.
Rate limiting: 20 req/60s por IP.

### Configuración del nodo DeepSeek (Code n8n)

```javascript
// Versión simplificada del código autocontenido
const pregunta = $("Webhook").first().json.body?.pregunta || "";

// Embedding con Ollama
const ollamaResp = await this.helpers.httpRequest({
  method: "POST", url: "http://localhost:11434/api/embeddings",
  body: { model: "nomic-embed-text", prompt: pregunta }, json: true
});
const vector = ollamaResp.embedding || [];

// Búsqueda Qdrant
const qdrantResp = await this.helpers.httpRequest({
  method: "POST",
  url: "http://localhost:6333/collections/villadeciria/points/search",
  body: { vector, limit: 10, with_payload: true }, json: true
});

// Llamada a DeepSeek AI
const response = await this.helpers.httpRequest({
  method: "POST",
  url: "https://opencode.ai/zen/v1/chat/completions",
  headers: { "Authorization": "Bearer sk-..." },
  body: { model: "deepseek-v4-flash-free", messages: [...] },
  json: true
});
```

---

## 8. Servicios Docker

| Contenedor | Imagen | Puerto | Red | Estado |
|------------|--------|--------|-----|--------|
| `qdrant` | `qdrant/qdrant:latest` | `6333-6334` | bridge (`172.17.0.2`) | Up |
| `n8n_local` | `docker.n8n.io/n8nio/n8n:latest` | `5678` | host | Up |

### Qdrant

- Colección: `villadeciria` (281 vectores)
- Dimensión: 768, Distancia: Cosine
- Almacenamiento: `/disk4T/qdrant_storage`
- API: `http://localhost:6333`

### n8n

- Editor: `https://n8n.villadeciria.com`
- Workflow activo: "Chat Villa de Ciria - DeepSeek" (ID: `CYh7U8T7M6MTrUO6`)
- 5 nodos (1 desconectado): Webhook → Ollama Embedding → Parse Embedding → [Qdrant Search] → Chat con DeepSeek
- BD: `/home/chronosdrift01/n8n/data/database.sqlite`

### Ollama

- API: `http://localhost:11434`
- Modelos:
  - `nomic-embed-text:latest` (embedding 768d, 137M)
  - `llama3.2:latest` (chat, 2.0 GB)
  - `phi3:latest` (chat, 2.2 GB)

---

## 9. Apache — Virtual Host

- Dominio: `villadeciria.com` (HTTP → HTTPS)
- Aliases: `www.villadeciria.com`, `villadeciria.es`, `www.villadeciria.es`
- Subdominio: `n8n.villadeciria.com` → proxy Docker
- SSL: Let's Encrypt (renovación certbot automática)
- HSTS: `max-age=31536000; includeSubDomains; preload`

### Proxies configurados

| Ruta | Destino | Propósito |
|------|---------|-----------|
| `/api/chat-n8n` | `http://localhost:5678/webhook/villa-chat` | Chat principal |
| `/api/chat` | `http://localhost:8099/` | Chat fallback |
| `n8n.villadeciria.com` | `http://localhost:5678/` | Editor n8n |

---

## 10. Credenciales

| Recurso | Valor |
|---------|-------|
| OpenCode Zen API Key | *(definida en la variable de entorno `ZEN_API_KEY`; ya no se hardcodea)* |
| OpenCode Zen Modelo | `deepseek-v4-flash-free` |
| OpenCode Zen URL | `https://opencode.ai/zen/v1/chat/completions` |

---

## 11. Ingesta de Conocimiento

### Scripts (ejecutar desde `/var/www/villadeciria.com/`)

| Comando | Descripción |
|---------|-------------|
| `python3 api/ingest_knowledge.py` | Ingesta completa |
| `python3 api/ingest_knowledge.py --recreate` | Recrear colección desde cero |
| `python3 api/ingest_knowledge.py --dry-run` | Vista previa sin insertar |
| `python3 api/ingest_knowledge.py --no-sources` | Sin fuentes externas |
| `python3 api/qdrant_admin.py stats` | Estadísticas de Qdrant |
| `python3 api/qdrant_admin.py search "texto"` | Búsqueda semántica |
| `python3 api/qdrant_admin.py list` | Listar documentos |
| `python3 api/qdrant_admin.py add source "texto"` | Añadir documento manual |
| `python3 api/qdrant_admin.py delete <id>` | Eliminar documento |

### Fuentes de datos

1. `data/datos.json` → placeData, infoData, activityData, festData
2. Fuentes externas web (definidas en `docs/FUENTES_EXTERNAS.md`) — 9 URLs scrapeadas vía web scraping

---

## 12. Dependencias CDN

| Recurso | URL |
|---------|-----|
| Tailwind CSS | `https://cdn.tailwindcss.com/3.4.16` |
| Remixicon | `https://cdn.jsdelivr.net/npm/remixicon@4.5.0/fonts/remixicon.css` |
| Pacifico | `https://fonts.googleapis.com/css2?family=Pacifico` |
| Montserrat | `https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700` |
| Open-Meteo | `https://api.open-meteo.com/v1/forecast` |

---

## 13. Mantenimiento

### Añadir contenido al chat

1. **Punto de interés**: editar `data/datos.json.placeData[]`
2. **Actividad/ruta**: editar `data/datos.json.activityData[]`
3. **Festividad**: editar `data/datos.json.festData[]`
4. **Fuente externa**: editar `docs/FUENTES_EXTERNAS.md`
5. Re-ejecutar: `python3 api/ingest_knowledge.py --recreate`

### Añadir imágenes

1. Colocar en `assets/images/<categoría>/`
2. Referenciar en `data/datos.json`
3. Generar thumbnail correspondiente

### Invalidar caché

Incrementar `?v=` en `css/style.css` y `js/script.js` (en `index.html`).

### Build CSS (Tailwind local)

```bash
npm run build:css
```
