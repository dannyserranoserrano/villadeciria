# Villa de Ciria — Web Informativa y Turística

Proyecto web completo para la promoción turística y cultural de **Ciria, Soria (España)**. Single Page Application (SPA) estática con chatbot de Inteligencia Artificial basado en RAG (Retrieval-Augmented Generation).

---

## Tabla de contenidos

- [Descripción general](#descripción-general)
- [Características principales](#características-principales)
- [Arquitectura técnica](#arquitectura-técnica)
- [Stack tecnológico](#stack-tecnológico)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Requisitos previos](#requisitos-previos)
- [Instalación y configuración](#instalación-y-configuración)
- [Ejecución del proyecto](#ejecución-del-proyecto)
- [Sistema de diseño](#sistema-de-diseño)
- [Componentes y secciones de la web](#componentes-y-secciones-de-la-web)
- [Modelo de datos](#modelo-de-datos)
- [Chat IA — Arquitectura RAG](#chat-ia--arquitectura-rag)
- [Base de conocimiento vectorial](#base-de-conocimiento-vectorial)
- [Servicios Docker](#servicios-docker)
- [Configuración de Apache](#configuración-de-apache)
- [Manual de mantenimiento](#manual-de-mantenimiento)
- [Comandos útiles](#comandos-útiles)
- [Solución de problemas](#solución-de-problemas)
- [Licencia](#licencia)

---

## Descripción general

**Villa de Ciria** es un sitio web informativo y turístico dedicado al municipio de Ciria, en la provincia de Soria, Castilla y León. El proyecto combina una experiencia web moderna y visualmente atractiva con un sistema de chatbot inteligente capaz de responder preguntas sobre la localidad, su historia, monumentos, actividades turísticas y festividades.

El sitio está diseñado para visitantes potenciales, turistas, senderistas y cualquier persona interesada en descubrir los encantos de Ciria.

### Objetivos del proyecto

- **Presencia web** profesional y atractiva para Ciria
- **Información turística** completa: historia, arquitectura, gastronomía, actividades
- **Chatbot IA** que responde preguntas sobre la localidad usando conocimiento vectorial
- **SEO optimizado** para motores de búsqueda (JSON-LD, sitemap, robots.txt)
- **Analítica** integrada con Matomo (auto-alojado, privacidad)
- **Responsive** para todos los dispositivos (móvil, tablet, escritorio)

---

## Características principales

- **Hero a pantalla completa** con imagen del castillo y widget de clima en tiempo real
- **Carrusel de destacados** con auto-avance cada 7 segundos
- **Galería multimedia** organizada por categorías (Calles, Paisajes, Festividades)
- **Mapa interactivo** con puntos de interés geolocalizados y vista 360°
- **Sección de información** con historia, arquitectura y gastronomía
- **Tarjetas de servicios** con información de contacto y horarios
- **Actividades y rutas** con filtro por categoría (senderismo, gastronomía, cultura, festividades)
- **Chat IA** (widget flotante) con arquitectura RAG: n8n + Qdrant + Ollama + DeepSeek AI
- **Widget meteorológico** con datos de Open-Meteo API
- **Footer** con enlaces rápidos, redes sociales e información legal
- **Menú responsive** con navegación suave por anclas

---

## Arquitectura técnica

```
┌─────────────────────────────────────────────────────────────┐
│                     VISITANTE (Browser)                     │
│                                                             │
│  index.html  ───  Tailwind CSS  ───  JavaScript vanilla    │
│       │                                    │                │
│       ▼                                    ▼                │
│  GET datos.json                    POST /api/chat-n8n       │
│  (POIs, galería, etc.)            (pregunta del usuario)    │
└──────────┬────────────────────────────┬────────────────────┘
           │                            │
           ▼                            ▼
┌──────────────────┐      ┌──────────────────────────────────┐
│   Apache 2.4     │      │        Apache → n8n proxy        │
│   (servidor web) │      │  localhost:5678/webhook/villa-chat│
│                  │      └───────────────┬──────────────────┘
│  /var/www/       │                      │
│  villadeciria.   │                      ▼
│  com/            │      ┌──────────────────────────────────┐
│                  │      │     n8n Workflow "Chat Villa"    │
└──────────────────┘      │                                  │
                          │  Webhook → Ollama Embedding      │
                          │         → Qdrant Search          │
                          │         → DeepSeek AI            │
                          └──────────┬───────────┬───────────┘
                                     │           │
                                     ▼           ▼
                          ┌──────────┐  ┌────────────────┐
                          │ Qdrant   │  │ Ollama          │
                          │ :6333    │  │ :11434          │
                          │ (281 vec)│  │ nomic-embed-text│
                          └──────────┘  └────────────────┘
```

### Flujo del Chat IA

1. El usuario escribe una pregunta en el widget de chat
2. JavaScript envía un `POST /api/chat-n8n` con `{"pregunta": "..."}`
3. Apache redirige al webhook de n8n (`localhost:5678/webhook/villa-chat`)
4. n8n genera un embedding de la pregunta con Ollama (`nomic-embed-text`)
5. Se busca contexto relevante en Qdrant (colección `villadeciria`)
6. Se construye un prompt con el contexto recuperado
7. DeepSeek AI genera una respuesta basada en el contexto
8. Se devuelve `{respuesta, fuentes}` al frontend
9. Si n8n falla (>5s timeout), JavaScript usa el fallback Python (`/api/chat`, puerto 8099)

---

## Stack tecnológico

### Frontend

| Tecnología | Versión | Propósito |
|------------|---------|-----------|
| HTML5 semántico | - | Estructura de la página (`index.html`) |
| Tailwind CSS | 3.4.16 | Framework CSS utility-first |
| JavaScript vanilla | ES6+ | Toda la lógica del cliente |
| Google Fonts | - | Pacifico (títulos) + Montserrat (cuerpo) |
| Remixicon | 4.5.0 | Iconografía |
| Open-Meteo API | - | Datos meteorológicos |

### Backend y servicios

| Servicio | Tecnología | Puerto | Propósito |
|----------|------------|--------|-----------|
| Servidor web | Apache 2.4 | 80/443 | Servir archivos estáticos y proxy |
| Chat IA (principal) | n8n | 5678 | Workflow de automatización |
| Chat IA (fallback) | Python | 8099 | API de chat alternativa |
| Base vectorial | Qdrant | 6333/6334 | Almacenamiento y búsqueda semántica |
| Embeddings | Ollama | 11434 | Generación de vectores |
| LLM | DeepSeek AI | - | Generación de respuestas |
| Analítica | Matomo v5.x | - | Estadísticas de visitas |

---

## Estructura del proyecto

```
villaDeCiriaPRO/
├── index.html                  # Página principal (SPA ~710 líneas)
├── css/
│   ├── style.css               # Estilos personalizados (~173 líneas)
│   ├── tailwind-input.css      # Entrada Tailwind (build local)
│   └── tailwind-output.css     # Salida CSS compilada
├── js/
│   └── script.js               # Toda la lógica JavaScript (~813 líneas)
├── data/
│   └── datos.json              # Contenido dinámico del sitio
├── api/
│   ├── chat_api.py             # API Python de chat (fallback)
│   ├── ingest_knowledge.py     # Script de ingesta a Qdrant
│   └── qdrant_admin.py         # CLI de administración Qdrant
├── assets/
│   └── images/                 # Imágenes organizadas por categoría
│       ├── Castillo/
│       ├── Calles/
│       ├── Paisajes/
│       ├── Festividades/
│       ├── Gastronomia/
│       └── Actividades/
├── docs/
│   ├── PROYECTO.md             # Documentación técnica completa
│   ├── FUENTES_EXTERNAS.md     # URLs para ingesta vectorial
│   └── INGESTA_VALORES.md      # Documentación de la base de conocimiento
├── matomo/                     # Analítica Matomo auto-alojada
├── package.json                # Dependencias npm (Tailwind)
├── tailwind.config.js          # Configuración de Tailwind
├── postcss.config.js           # Configuración PostCSS
├── site.webmanifest            # PWA manifest
├── sitemap.xml                 # Sitemap para SEO
├── robots.txt                  # Reglas para bots de búsqueda
└── node_modules/               # Dependencias npm instaladas
```

---

## Requisitos previos

### Para desarrollo frontend

- **Node.js** ≥ 16.x (para compilar Tailwind CSS)
- **npm** ≥ 8.x
- Un navegador web moderno

### Para el sistema completo (producción)

- **Servidor Linux** con Apache 2.4
- **Docker** y **Docker Compose**
- **Python** ≥ 3.8 (para scripts de ingesta y API fallback)
- **Ollama** instalado y ejecutándose
- Dominio con certificado SSL (Let's Encrypt)

### Dependencias Python

```bash
pip install requests qdrant-client ollama
```

---

## Instalación y configuración

### 1. Clonar el repositorio

```bash
git clone https://github.com/usuario/villaDeCiriaPRO.git
cd villaDeCiriaPRO
```

### 2. Instalar dependencias npm

```bash
npm install
```

### 3. Configurar Tailwind CSS

El proyecto usa Tailwind CSS vía CDN en producción, pero para desarrollo local puedes compilar:

```bash
# Compilar CSS con Tailwind
npm run build:css
```

### 4. Configurar variables de entorno (opcional)

Para la API de chat fallback, se pueden configurar estas variables:

```bash
export OLLAMA_URL=http://localhost:11434    # URL de Ollama
export QDRANT_URL=http://localhost:6333     # URL de Qdrant
export CHAT_PORT=8099                        # Puerto del servidor
export CHAT_HOST=127.0.0.1                   # Interfaz de escucha (solo local)
```

### 5. Configurar servicios Docker

```bash
# Iniciar Qdrant
docker run -d --name qdrant \
  -p 6333:6333 -p 6334:6334 \
  -v /disk4T/qdrant_storage:/qdrant/storage \
  qdrant/qdrant:latest

# Iniciar n8n
docker run -d --name n8n_local \
  --network host \
  -v /home/chronosdrift01/n8n/data:/home/node/.n8n \
  docker.n8n.io/n8nio/n8n:latest
```

### 6. Configurar Ollama

```bash
# Instalar modelos necesarios
ollama pull nomic-embed-text    # Para embeddings (768d)
ollama pull llama3.2            # Para chat (opcional, backup)
ollama pull phi3                # Para chat (opcional, backup)
```

### 7. Configurar Apache Virtual Host

```apache
<VirtualHost *:80>
    ServerName villadeciria.com
    ServerAlias www.villadeciria.com villadeciria.es www.villadeciria.es
    Redirect permanent / https://villadeciria.com/
</VirtualHost>

<VirtualHost *:443>
    ServerName villadeciria.com
    ServerAlias www.villadeciria.com villadeciria.es www.villadeciria.es
    
    DocumentRoot /var/www/villadeciria.com
    
    SSLEngine on
    SSLCertificateFile /etc/letsencrypt/live/villadeciria.com/fullchain.pem
    SSLCertificateKeyFile /etc/letsencrypt/live/villadeciria.com/privkey.pem
    
    # HSTS
    Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains; preload"
    
    # Proxy chat n8n
    ProxyPass /api/chat-n8n http://localhost:5678/webhook/villa-chat
    ProxyPassReverse /api/chat-n8n http://localhost:5678/webhook/villa-chat
    
    # Proxy chat fallback Python
    ProxyPass /api/chat http://localhost:8099/
    ProxyPassReverse /api/chat http://localhost:8099/
    
    # Proxy n8n editor (subdominio)
    <VirtualHost *:443>
        ServerName n8n.villadeciria.com
        ProxyPass / http://localhost:5678/
        ProxyPassReverse / http://localhost:5678/
    </VirtualHost>
</VirtualHost>
```

---

## Ejecución del proyecto

### Desarrollo local

```bash
# Abrir directamente en navegador
open index.html

# O usar un servidor local
npx serve .
# o
python3 -m http.server 8000
```

### Compilar CSS (desarrollo)

```bash
npm run build:css
```

### Ejecutar API de chat fallback

```bash
cd /var/www/villadeciria.com
python3 api/chat_api.py
# El servidor escucha en http://localhost:8099
```

### Producción (servidor)

El sitio se sirve estáticamente desde Apache. No hay proceso de build ni compilación para producción.

```bash
# Reiniciar Apache tras cambios de configuración
sudo systemctl restart apache2

# Verificar estado
sudo systemctl status apache2
```

---

## Sistema de diseño

### Paleta de colores

| Token | Valor | Uso |
|-------|-------|-----|
| `primary` | `#2563eb` (blue-600) | Botones, iconos, enlaces, hover |
| `bg-primary/10` | `rgba(37,99,235,0.1)` | Fondos de iconos en tarjetas |
| `text-gray-700` | `#374151` | Texto principal |
| `bg-gray-50` | `#f9fafb` | Fondos de secciones alternas |
| `bg-gray-900` | `#111827` | Footer, barra de navegación |
| `gallery-overlay` | `rgba(0,0,0,0.7)` | Overlay hover en galería |

### Tipografía

- **Cuerpo:** Montserrat, 18px base (16px en móvil)
- **Títulos y logo:** Pacifico
- **Tamaños:** h2 = 2.25rem, h3 = 1.5rem; en móvil: h2 = 1.75rem

### Bordes y sombras

- `rounded-button`: 0.5rem — todos los botones
- `rounded-lg`: 0.5rem — tarjetas, modales, imágenes
- `shadow-md` → tarjetas, `shadow-lg` → hover, `shadow-xl` → modales

### Transiciones

```css
transition-colors, transition-shadow, transition-opacity, transition-transform
transition-all 0.3s ease    /* activity-card */
transform 0.5s ease-in-out  /* carrusel */
```

---

## Componentes y secciones de la web

### Hero / Header

- Full viewport (`height: 100vh`)
- Fondo: gradiente oscuro sobre imagen del castillo
- Navbar fijo con efecto blur y opacidad
- Menú responsive (desktop: flex, mobile: toggle)
- Widget de clima en tiempo real (Open-Meteo API)
- CTA "Explorar Ahora" que abre modal de bienvenida

### Carrusel de Destacados (`#destacados`)

- Slides dinámicos desde `datos.json` → `placeData[].featured`
- Navegación: flechas prev/next + indicadores de puntos
- Auto-avance cada 7 segundos (se pausa al abrir modal de imagen)

### Galería Multimedia (`#galeria`)

- 3 categorías: Calles, Paisajes, Festividades
- Festividades con sub-galerías anidadas (Semana Santa, Agosto)
- Modal de thumbnails (180x135px)
- Imágenes clickeables → modal a pantalla completa

### Mapa Interactivo (`#mapa`)

- Lista dinámica de POIs desde `datos.json`
- Iframe de Google Maps embebido
- Toggle 360°: cambia a Street View
- Click en POI → centra mapa + popup informativo

### Información de la Villa (`#informacion`)

- 3 tarjetas: Historia, Arquitectura, Gastronomía
- Modal con título + imagen + texto detallado

### Servicios (`#servicios`)

- Tarjetas: Centro de Salud, Farmacias, Otros Servicios
- Incluye enlaces tel:, direcciones y horarios

### Actividades (`#actividades`)

- Tarjetas dinámicas desde `datos.json` → `activityData[]` + `festData[]`
- 4 categorías: Senderismo, Gastronomía, Cultura, Festividades
- Sistema de filtrado por categoría con botones
- Modal de detalle con información completa

### Chat IA (widget flotante)

- Botón flotante inferior derecho
- Burbujas de mensajes usuario/bot
- Indicador de escritura (tres puntos animados)
- Envío: `POST /api/chat-n8n` (n8n), fallback `POST /api/chat` (Python)

### Widget Meteorológico

- Datos en tiempo real de Open-Meteo API
- Temperatura, sensación térmica, viento
- Iconos dinámicos según código meteorológico WMO

### Footer

- Grid 3 columnas: logo + redes sociales, enlaces rápidos, contacto
- Enlaces legales → modal con textos desde `datos.json`

---

## Modelo de datos

El contenido dinámico del sitio se almacena en `data/datos.json` con la siguiente estructura:

### `placeData[]` — Puntos de interés

```json
{
  "id": 1,
  "name": "Castillo de Ciria",
  "description": "Fortaleza medieval del siglo XV...",
  "icon": "ri-building-2-line",
  "tags": ["historia", "castillo"],
  "coords": "41.618876,-1.966736",
  "image": "assets/images/Castillo/DJI_0846.webp",
  "service_contact": "",
  "featured": true
}
```

### `galleryData{}` — Galerías multimedia

```json
{
  "calles": {
    "title": "Calles de Ciria",
    "images": ["assets/images/Calles/img1.webp", "..."]
  },
  "festividades": {
    "title": "Festividades",
    "groups": [
      { "title": "Semana Santa", "images": ["..."] },
      { "title": "Fiestas de Agosto", "images": ["..."] }
    ]
  }
}
```

### `infoData{}` — Información textual

```json
{
  "historia": {
    "title": "Historia",
    "image": "assets/images/Castillo/historia.webp",
    "description": "Ciria tiene sus orígenes en la..."
  },
  "arquitectura": { "..." },
  "gastronomia": { "..." }
}
```

### `activityData[]` — Actividades y rutas

```json
{
  "id": 1,
  "name": "Ruta del Río Ciria",
  "description": "Sendero circular de dificultad media...",
  "type": "senderismo",
  "difficulty": "media",
  "season": "Todo el año",
  "image": "assets/images/Actividades/ruta-rio.webp"
}
```

Tipos válidos: `senderismo`, `gastronomia`, `cultura`, `festividades`

### `festData[]` — Festividades

```json
{
  "id": 1,
  "name": "Semana Santa",
  "description": "Celebración con procesiones...",
  "place": "Iglesia de San Miguel",
  "date": "Marzo/Abril",
  "type": "festividades",
  "image": "assets/images/Festividades/semana-santa.webp"
}
```

### `legalTexts{}` — Textos legales

```json
{
  "privacidad": {
    "title": "Política de Privacidad",
    "description": "En cumplimiento del RGPD..."
  }
}
```

---

## Chat IA — Arquitectura RAG

### Componentes del sistema

| Componente | Función | URL |
|------------|---------|-----|
| Frontend | Widget de chat en JS | `index.html` |
| Apache Proxy | Redirección a n8n | `/api/chat-n8n` |
| n8n Workflow | Orquestación RAG | `localhost:5678/webhook/villa-chat` |
| Ollama | Generación de embeddings | `localhost:11434` |
| Qdrant | Búsqueda semántica | `localhost:6333` |
| DeepSeek AI | Generación de respuestas | `opencode.ai/zen/v1/chat/completions` |

### Workflow de n8n

```
Webhook (POST /webhook/villa-chat)
    │
    ▼
Ollama Embedding (nomic-embed-text, 768d)
    │
    ▼
Parse Embedding (extrae vector)
    │
    ▼
Chat con DeepSeek (Code node autocontenido):
    ├── Genera embedding de la pregunta
    ├── Busca contexto en Qdrant (top 10)
    ├── Construye prompt con contexto
    └── Llama a DeepSeek AI
    │
    ▼
Devuelve {respuesta, fuentes}
```

### API del Chat

**Solicitud:**
```http
POST /api/chat-n8n
Content-Type: application/json

{
  "pregunta": "¿Qué monumentos hay en Ciria?"
}
```

**Respuesta:**
```json
{
  "respuesta": "Ciria cuenta con varios monumentos destacables...",
  "fuentes": ["Castillo de Ciria", "Iglesia de San Miguel"]
}
```

### Fallback Python

Si n8n no responde en 5 segundos, el frontend usa la API Python (`api/chat_api.py`) en el puerto 8099 con la misma lógica RAG.

**Configuración via variables de entorno:**

| Variable | Default | Descripción |
|----------|---------|-------------|
| `OLLAMA_URL` | `http://localhost:11434` | URL de Ollama |
| `QDRANT_URL` | `http://localhost:6333` | URL de Qdrant |
| `CHAT_PORT` | `8099` | Puerto del servidor |
| `CHAT_HOST` | `127.0.0.1` | Interfaz de escucha (por defecto solo local; antes `0.0.0.0`) |

---

## Base de conocimiento vectorial

### Colección Qdrant: `villadeciria`

| Propiedad | Valor |
|-----------|-------|
| Dimensión | 768 |
| Distancia | Cosine |
| Modelo de embedding | `nomic-embed-text` (Ollama) |
| Chunk max length | 500 caracteres |
| Total vectores | 281 (junio 2026) |

### Fuentes de datos

#### 1. `data/datos.json` (contenido estructurado)

| Tipo de fuente | Descripción | Metadatos |
|----------------|-------------|-----------|
| `punto_interes` | POIs del mapa | `{ id, tags[], name }` |
| `historia` | Sección de historia | `{ section, title }` |
| `arquitectura` | Sección de arquitectura | `{ section, title }` |
| `gastronomia` | Sección de gastronomía | `{ section, title }` |
| `actividad` | Actividades y rutas | `{ id, type, name }` |
| `festividad` | Festividades | `{ id, type, name }` |

#### 2. Fuentes externas web (12 URLs)

Definidas en `docs/FUENTES_EXTERNAS.md`. Incluyen:

- Portal oficial del ayuntamiento (`ciria.es`)
- Diccionario Madoz (historia)
- Wikipedia (historia y personajes)
- Diputación de Soria
- Guías de turismo y senderismo
- Videos de YouTube
- PDFs históricos

### Scripts de ingesta

```bash
# Ingesta completa (añade sin borrar)
python3 api/ingest_knowledge.py

# Recrear colección desde cero
python3 api/ingest_knowledge.py --recreate

# Solo vista previa (sin insertar)
python3 api/ingest_knowledge.py --dry-run

# Sin fuentes externas
python3 api/ingest_knowledge.py --no-sources
```

### Scripts de administración

```bash
# Ver estadísticas de Qdrant
python3 api/qdrant_admin.py stats

# Búsqueda semántica
python3 api/qdrant_admin.py search "castillo medieval"

# Listar todos los documentos
python3 api/qdrant_admin.py list

# Añadir documento manual
python3 api/qdrant_admin.py add "fuente" "Texto del documento"

# Eliminar documento por ID
python3 api/qdrant_admin.py delete <id>
```

---

## Servicios Docker

| Contenedor | Imagen | Puerto | Red | Estado |
|------------|--------|--------|-----|--------|
| `qdrant` | `qdrant/qdrant:latest` | 6333-6334 | bridge | Up |
| `n8n_local` | `docker.n8n.io/n8nio/n8n:latest` | 5678 | host | Up |

### Qdrant

- **Colección:** `villadeciria` (281 vectores)
- **Almacenamiento:** `/disk4T/qdrant_storage`
- **API:** `http://localhost:6333`
- **Dashboard:** `http://localhost:6333/dashboard`

### n8n

- **Editor:** `https://n8n.villadeciria.com`
- **Workflow activo:** "Chat Villa de Ciria - DeepSeek" (ID: `CYh7U8T7M6MTrUO6`)
- **Base de datos:** `/home/chronosdrift01/n8n/data/database.sqlite`

### Ollama

- **API:** `http://localhost:11434`
- **Modelos instalados:**
  - `nomic-embed-text:latest` — Embedding 768d (137 MB)
  - `llama3.2:latest` — Chat (2.0 GB)
  - `phi3:latest` — Chat (2.2 GB)

---

## Configuración de Apache

### Dominio principal

- `villadeciria.com` (HTTP → HTTPS automático)
- Aliases: `www.villadeciria.com`, `villadeciria.es`, `www.villadeciria.es`

### Subdominio

- `n8n.villadeciria.com` → Editor de n8n (proxy a `localhost:5678`)

### SSL/TLS

- Certificado: Let's Encrypt
- Renovación: Automática vía certbot
- HSTS: `max-age=31536000; includeSubDomains; preload`

### Proxies configurados

| Ruta | Destino | Propósito |
|------|---------|-----------|
| `/api/chat-n8n` | `http://localhost:5678/webhook/villa-chat` | Chat principal (n8n) |
| `/api/chat` | `http://localhost:8099/` | Chat fallback (Python) |
| `n8n.villadeciria.com` | `http://localhost:5678/` | Editor n8n |

---

## Manual de mantenimiento

### Añadir contenido al chat (base de conocimiento)

#### Añadir un nuevo punto de interés

1. Editar `data/datos.json` → `placeData[]`
2. Añadir el objeto con id, name, description, icon, tags, coords, image
3. Ejecutar la re-ingesta:

```bash
cd /var/www/villadeciria.com
python3 api/ingest_knowledge.py --recreate
```

#### Añadir una nueva actividad

1. Editar `data/datos.json` → `activityData[]`
2. Añadir el objeto con id, name, description, type, difficulty, season, image
3. Re-ejecutar la ingesta

#### Añadir una nueva festividad

1. Editar `data/datos.json` → `festData[]`
2. Añadir el objeto con id, name, description, place, date, type, image
3. Re-ejecutar la ingesta

#### Añadir una fuente externa

1. Editar `docs/FUENTES_EXTERNAS.md`
2. Añadir entrada en formato YAML:
   ```yaml
   - url: "https://..."
     tipo: web
     etiquetas: [tag1, tag2]
   ```
3. Re-ejecutar la ingesta

### Añadir imágenes

1. Colocar la imagen en `assets/images/<categoría>/`
2. Usar formato `.webp` optimizado
3. Referenciar la ruta en `data/datos.json`
4. Generar thumbnail correspondiente si es necesario

### Invalidar caché del navegador

Incrementar el parámetro `?v=` en las referencias CSS y JS en `index.html`:

```html
<link rel="stylesheet" href="css/style.css?v=2">
<script src="js/script.js?v=2"></script>
```

### Actualizar dependencias

```bash
# Actualizar Tailwind CSS
npm update tailwindcss

# Reconstruir CSS
npm run build:css
```

### Actualizar modelos de Ollama

```bash
# Verificar actualizaciones disponibles
ollama list

# Pull del modelo más reciente
ollama pull nomic-embed-text
ollama pull llama3.2
```

### Respaldos

```bash
# Respaldar datos.json
cp data/datos.json data/datos.json.bak.$(date +%Y%m%d)

# Respaldar base Qdrant
cp -r /disk4T/qdrant_storage /backup/qdrant_$(date +%Y%m%d)

# Respaldar configuración Apache
cp /etc/apache2/sites-available/villadeciria.conf /backup/
```

---

## Comandos útiles

### Desarrollo

```bash
# Compilar CSS
npm run build:css

# Servidor local de desarrollo
npx serve .

# Abrir en navegador
open index.html
```

### Producción

```bash
# Reiniciar Apache
sudo systemctl restart apache2

# Verificar logs de Apache
sudo tail -f /var/log/apache2/villadeciria_error.log

# Verificar estado de Docker
docker ps

# Ver logs de n8n
docker logs n8n_local -f

# Ver logs de Qdrant
docker logs qdrant -f
```

### Base de conocimiento

```bash
# Verificar estadísticas
python3 api/qdrant_admin.py stats

# Buscar en la base
python3 api/qdrant_admin.py search "castillo"

# Recrear colección
python3 api/ingest_knowledge.py --recreate

# Vista previa de ingesta
python3 api/ingest_knowledge.py --dry-run
```

### Monitoreo

```bash
# Verificar que Ollama responde
curl http://localhost:11434/api/tags

# Verificar que Qdrant responde
curl http://localhost:6333/collections

# Verificar que n8n responde
curl http://localhost:5678/healthz

# Verificar API de chat
curl -X POST http://localhost:8099/ -H "Content-Type: application/json" -d '{"pregunta":"test"}'
```

---

## Solución de problemas

### El chat no responde

1. Verificar que Ollama está ejecutándose: `curl http://localhost:11434/api/tags`
2. Verificar que Qdrant tiene datos: `python3 api/qdrant_admin.py stats`
3. Verificar que n8n está activo: `docker logs n8n_local --tail 20`
4. Revisar logs de Apache: `sudo tail -f /var/log/apache2/villadeciria_error.log`
5. Probar el fallback Python: `curl -X POST http://localhost:8099/ -H "Content-Type: application/json" -d '{"pregunta":"test"}'`

### Las imágenes no cargan

1. Verificar que las rutas en `datos.json` son correctas
2. Comprobar que los archivos existen en `assets/images/`
3. Verificar permisos de Apache: `ls -la /var/www/villadeciria.com/assets/`

### CSS no se aplica

1. Verificar que `tailwind-output.css` existe
2. Reconstruir: `npm run build:css`
3. Incrementar `?v=` en `index.html` para invalidar caché

### Errores en consola del navegador

1. Abrir DevTools (F12) → pestaña Console
2. Verificar que `datos.json` se carga correctamente
3. Comprobar que no hay errores de CORS

### Docker no inicia

```bash
# Reiniciar Docker
sudo systemctl restart docker

# Verificar estado
docker ps -a

# Recrear contenedores
docker-compose down && docker-compose up -d
```

---

## SEO y Analítica

### SEO

- **JSON-LD** (Schema.org): estructura de datos para el navegador
- **Open Graph / Twitter Cards**: metadatos para compartir en redes
- **sitemap.xml**: mapa del sitio para motores de búsqueda
- **robots.txt**: reglas de rastreo para bots
- **HTML semántico**: uso correcto de `<header>`, `<main>`, `<section>`, `<article>`, `<footer>`

### Analítica Matomo

- Matomo v5.x auto-alojado en `/matomo/`
- Recopilación de estadísticas de visitas
- Respeto a la privacidad (sin dependencia de Google Analytics)

---

## Credenciales

| Recurso | Valor |
|---------|-------|
| OpenCode Zen Modelo | `space-bunny-free` |
| OpenCode Zen URL | `https://opencode.ai/zen/v1/chat/completions` |

> **Nota:** Las API keys y credenciales sensibles no deben compartirse ni commitearse al repositorio.

---

## Dependencias CDN

| Recurso | URL |
|---------|-----|
| Tailwind CSS | `https://cdn.tailwindcss.com/3.4.16` |
| Remixicon | `https://cdn.jsdelivr.net/npm/remixicon@4.5.0/fonts/remixicon.css` |
| Pacifico | `https://fonts.googleapis.com/css2?family=Pacifico` |
| Montserrat | `https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700` |
| Open-Meteo | `https://api.open-meteo.com/v1/forecast` |

---

## Licencia

Este proyecto es privado. Todos los derechos reservados.

---

*Última actualización: Junio 2026*
