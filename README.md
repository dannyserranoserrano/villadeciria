# VilladeciriaWeb

Proyecto **Vite + React** unificado de la web de **Villa de Ciria** y sus
aplicaciones (empezando por **Kedamos**). Todo comparte el mismo **Header**,
**Footer** y estilo visual.

## Estructura

```
src/
├── lib/                 supabase.js, authContext.jsx, api.js, format.js
├── components/
│   ├── layout/          Header.jsx, Footer.jsx, Layout.jsx   (compartidos)
│   ├── ProtectedRoute.jsx
│   └── EventForm.jsx
├── apps/
│   ├── web/             páginas de la web (Home, Galería, Mapa, …)
│   └── kedamos/         app de eventos (eventos, reservas, perfil, admin)
├── App.jsx              rutas
└── index.css            Tailwind + tema Villa de Ciria
```

## Rutas

| Ruta | Contenido |
| --- | --- |
| `/` | Portada de la web |
| `/galeria`, `/mapa`, `/informacion`, `/servicios`, `/actividades` | Secciones de la web |
| `/eventos`, `/eventos/:id` | Kedamos: eventos (público) |
| `/eventos/nuevo`, `/eventos/:id/editar`, `/mis-reservas`, `/perfil` | Kedamos (requiere sesión) |
| `/admin/actividades`, `/admin/usuarios` | Kedamos (admin) |
| `/login`, `/registro` | Autenticación (Supabase) |

## Stack

- Vite + React 19 + React Router 7
- Tailwind CSS 3 (tema Villa de Ciria: Pacifico/Montserrat, azul `#2563eb`)
- Supabase (Auth + PostgreSQL + RLS)

## Desarrollo

```bash
npm install
cp .env.example .env   # rellena VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY
npm run dev            # http://localhost:3000
npm run build
npm run lint
```

## Roadmap

1. ✅ Proyecto unificado + layout compartido + Kedamos integrado.
2. ⏳ Contenido de la web a Supabase (POIs, galería, info, servicios, actividades, festividades, legal).
3. ⏳ Imágenes en **Cloudflare R2** (servicio propio de subida) y vídeos por **YouTube**.
4. ⏳ Migrar la UI de la web actual a componentes React.
5. ⏳ Despliegue en `villadeciria.com` (con redirección desde `kedamos.villadeciria.com`).
