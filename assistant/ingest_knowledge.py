#!/usr/bin/env python3
"""
Ingesta de conocimiento para el asistente de Villa de Ciria.

- Contenido principal desde data/datos.json (puntos de interés, información,
  actividades, festividades, textos legales) y servicios (estáticos).
- Fuentes externas: solo se ingiere contenido textual limpio (HTML/texto).
  Se descartan binarios/PDF y fragmentos con caracteres corruptos.

Uso (desde la raíz del repo):
  python3 assistant/ingest_knowledge.py --recreate
  python3 assistant/ingest_knowledge.py --dry-run
  python3 assistant/ingest_knowledge.py --no-sources
"""
import argparse
import fcntl
import hashlib
import json
import os
import re
import sys
import tempfile
from datetime import date, datetime
from html.parser import HTMLParser
from pathlib import Path

import requests


# Carga assistant/.env (si existe) para ejecuciones manuales, sin sobrescribir
# lo ya definido en el entorno. Así la ingesta usa la misma config que el servicio
# (p. ej. SUPABASE_URL, SUPABASE_ANON_KEY, OLLAMA_URL, QDRANT_URL).
def _load_env(path):
    try:
        with open(path, encoding="utf-8") as fh:
            for line in fh:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, value = line.split("=", 1)
                os.environ.setdefault(key.strip(), value.strip())
    except FileNotFoundError:
        pass


_load_env(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))

OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://localhost:11434")
QDRANT_URL = os.environ.get("QDRANT_URL", "http://localhost:6333")
COLLECTION = "villadeciria"
EMBED_MODEL = "nomic-embed-text"
EMBED_DIM = 768
PROJECT_DIR = os.environ.get("PROJECT_DIR", str(Path(__file__).resolve().parent))
SUPABASE_URL = os.environ.get("SUPABASE_URL", "https://uqwsknfgbpfzfahpgngh.supabase.co")
SUPABASE_KEY = os.environ.get("SUPABASE_ANON_KEY", "sb_publishable_cmq-XrFb2U-xEeAuskY_YA_i_MFQanX")
MAX_CHUNK_LENGTH = 600
MAX_SOURCE_CHARS = 60000  # límite por fuente externa

_http = requests.Session()


# ----------------------------------------------------------------------
# Embeddings / Qdrant
# ----------------------------------------------------------------------
def get_embedding(text):
    resp = _http.post(
        f"{OLLAMA_URL}/api/embeddings",
        # nomic-embed-text rinde mejor con el prefijo de tarea del documento.
        json={"model": EMBED_MODEL, "prompt": f"search_document: {text}"},
        timeout=60,
    )
    resp.raise_for_status()
    return resp.json()["embedding"]


def create_collection(recreate=False):
    exists = False
    try:
        r = requests.get(f"{QDRANT_URL}/collections/{COLLECTION}", timeout=5)
        exists = r.status_code == 200
    except requests.RequestException:
        pass

    if recreate and exists:
        print(f"  Eliminando colección '{COLLECTION}'...")
        requests.delete(f"{QDRANT_URL}/collections/{COLLECTION}", timeout=10)
        exists = False

    if exists:
        count = requests.get(f"{QDRANT_URL}/collections/{COLLECTION}", timeout=5).json()["result"]["points_count"]
        print(f"  Colección '{COLLECTION}' existe ({count} vectores)")
        return

    print(f"  Creando colección '{COLLECTION}'...")
    requests.put(
        f"{QDRANT_URL}/collections/{COLLECTION}",
        json={"vectors": {"size": EMBED_DIM, "distance": "Cosine"}},
        timeout=10,
    )


def build_points(chunks):
    print(f"  Generando embeddings para {len(chunks)} chunks...")
    points = []
    errors = 0
    for i, chunk in enumerate(chunks):
        try:
            emb = get_embedding(chunk["text"])
            pid = hashlib.md5(f"{chunk['source']}:{chunk['text']}".encode()).hexdigest()
            points.append({
                "id": pid,
                "vector": emb,
                "payload": {
                    "text": chunk["text"],
                    "source": chunk["source"],
                    "metadata": json.dumps(chunk.get("metadata", {}), ensure_ascii=False),
                },
            })
        except Exception as e:
            errors += 1
            if errors <= 3:
                print(f"    [!] Error chunk {i}: {e}")
        if (i + 1) % 20 == 0:
            print(f"    {i + 1}/{len(chunks)}...")
    return points


def upload_points(points):
    uniq = {p["id"]: p for p in points}
    points = list(uniq.values())

    for i in range(0, len(points), 100):
        batch = points[i:i + 100]
        r = requests.put(
            f"{QDRANT_URL}/collections/{COLLECTION}/points",
            json={"points": batch},
            timeout=120,
        )
        if r.status_code not in (200, 201):
            print(f"    [!] Error batch {i}: {r.text[:200]}")

    total = requests.get(f"{QDRANT_URL}/collections/{COLLECTION}", timeout=5).json()["result"]["points_count"]
    print(f"  Total en colección: {total} vectores")


def upload_chunks(chunks, dry_run=False, recreate=False):
    if not chunks:
        print("  No hay chunks")
        return
    points = build_points(chunks)
    if dry_run:
        print(f"  [DRY RUN] {len(points)} puntos")
        return
    if not points:
        print("  [!] No se generó ningún embedding; se conserva la colección actual.")
        return
    create_collection(recreate=recreate)
    upload_points(points)


# ----------------------------------------------------------------------
# Limpieza de texto
# ----------------------------------------------------------------------
def clean_text(text):
    if not text:
        return ""
    text = text.replace("\x00", " ")
    text = re.sub(r"[\uFFFD]", "", text)              # caracteres de reemplazo
    text = re.sub(r"[^\S\n]+", " ", text)             # espacios
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def is_usable(text):
    """Descarta texto corrupto/binario."""
    if not text or len(text) < 40:
        return False
    printable = sum(1 for c in text if c.isprintable() or c in "\n\t")
    if printable / len(text) < 0.9:
        return False
    letters = sum(1 for c in text if c.isalpha() or c.isspace())
    return (letters / len(text)) > 0.6


def chunk_text(text, source, max_len=MAX_CHUNK_LENGTH):
    chunks = []
    for para in text.split("\n\n"):
        para = para.strip()
        if len(para) < 40 or not is_usable(para):
            continue
        if len(para) <= max_len:
            chunks.append({"text": para, "source": source})
            continue
        buffer = ""
        for sentence in re.split(r"(?<=[.!?])\s+", para):
            if len(buffer) + len(sentence) + 1 > max_len and buffer:
                if is_usable(buffer):
                    chunks.append({"text": buffer.strip(), "source": source})
                buffer = sentence
            else:
                buffer += (" " if buffer else "") + sentence
        if buffer and is_usable(buffer):
            chunks.append({"text": buffer.strip(), "source": source})
    return chunks


# ----------------------------------------------------------------------
# Fuente principal: Supabase (contenido vivo)
# ----------------------------------------------------------------------
def _sb(table, params=""):
    r = _http.get(
        f"{SUPABASE_URL}/rest/v1/{table}?{params}",
        headers={"apikey": SUPABASE_KEY, "Authorization": f"Bearer {SUPABASE_KEY}"},
        timeout=20,
    )
    r.raise_for_status()
    return r.json()


def ingest_supabase():
    chunks = []
    try:
        for poi in _sb("site_places", "select=*&order=position"):
            text = f"{poi['name']}: {poi.get('description') or ''}"
            if poi.get("service_contact"):
                text += f" Contacto: {poi['service_contact']}."
            chunks.append({"text": clean_text(text), "source": "punto_interes",
                           "metadata": {"name": poi.get("name")}})

        for s in _sb("site_info", "select=*"):
            key = s.get("key") or "info"
            desc = s.get("description") or ""
            # Marca la sección de Historia como información actual para no
            # confundirla con los datos históricos (Catastro, Madoz, etc.).
            if key == "historia":
                desc = "Información actual de la villa de Ciria: " + desc
            for sc in chunk_text(clean_text(desc), key):
                sc["metadata"] = {"section": key, "title": s.get("title")}
                chunks.append(sc)

        for a in _sb("site_activities", "select=*&order=position"):
            text = (f"{a['name']}: {a.get('description') or ''} "
                    f"Dificultad: {a.get('difficulty') or 'N/A'}. Temporada: {a.get('season') or 'todo el año'}.")
            chunks.append({"text": clean_text(text), "source": "actividad",
                           "metadata": {"type": a.get("type"), "name": a.get("name")}})

        for f in _sb("site_festivities", "select=*&order=position"):
            text = (f"{f['name']}: {f.get('description') or ''} "
                    f"Lugar: {f.get('place') or 'N/A'}. Fecha: {f.get('date') or 'N/A'}.")
            chunks.append({"text": clean_text(text), "source": "festividad",
                           "metadata": {"name": f.get("name")}})

        for l in _sb("site_legal", "select=*"):
            chunks.append({"text": clean_text(f"{l.get('title') or ''}: {l.get('description') or ''}"),
                           "source": "legal", "metadata": {"section": l.get("key")}})

        # Próximos eventos (AppKedamos), para responder «¿qué hay este finde?».
        try:
            try:
                from zoneinfo import ZoneInfo
                _madrid = ZoneInfo("Europe/Madrid")
            except Exception:
                _madrid = None
            today = date.today().isoformat()
            for e in _sb("events", f"select=name,description,date_activity,price&date_activity=gte.{today}&order=date_activity.asc&limit=40"):
                raw = e.get("date_activity") or ""
                when = raw[:10]
                if _madrid is not None and raw:
                    try:
                        when = datetime.fromisoformat(raw.replace("Z", "+00:00")).astimezone(_madrid).date().isoformat()
                    except Exception:
                        when = raw[:10]
                text = f"Próximo evento programado en Villa de Ciria: {e.get('name')}, el {when}. {e.get('description') or ''}"
                price = e.get("price")
                if price not in (None, "", 0):
                    text += f" Precio: {price} €."
                chunks.append({"text": clean_text(text), "source": "evento",
                               "metadata": {"name": e.get("name"), "date": when}})
        except Exception as e:
            print(f"  [!] Eventos no disponibles ({e})")
    except Exception as e:
        print(f"  [!] Supabase no disponible ({e}); se usará datos.json")
        return []
    return [c for c in chunks if is_usable(c["text"])]


# ----------------------------------------------------------------------
# Respaldo: datos.json
# ----------------------------------------------------------------------
def ingest_datos_json():
    filepath = os.path.join(PROJECT_DIR, "data/datos.json")
    if not os.path.exists(filepath):
        print(f"  [!] No existe {filepath}")
        return []
    data = json.load(open(filepath, encoding="utf-8"))
    chunks = []

    for poi in data.get("placeData", []):
        text = f"{poi['name']}: {poi.get('description', '')}"
        if poi.get("service_contact"):
            text += f" Contacto: {poi['service_contact']}."
        chunks.append({"text": clean_text(text), "source": "punto_interes",
                       "metadata": {"id": poi.get("id"), "name": poi.get("name")}})

    for key in ["historia", "arquitectura", "gastronomia"]:
        s = data.get("infoData", {}).get(key)
        if not s:
            continue
        for sc in chunk_text(clean_text(s["description"]), key):
            sc["metadata"] = {"section": key, "title": s.get("title")}
            chunks.append(sc)

    for act in data.get("activityData", []):
        text = (f"{act['name']}: {act.get('description', '')} "
                f"Dificultad: {act.get('difficulty', 'N/A')}. Temporada: {act.get('season', 'todo el año')}.")
        chunks.append({"text": clean_text(text), "source": "actividad",
                       "metadata": {"id": act.get("id"), "type": act.get("type"), "name": act.get("name")}})

    for fest in data.get("festData", []):
        text = (f"{fest['name']}: {fest.get('description', '')} "
                f"Lugar: {fest.get('place', 'N/A')}. Fecha: {fest.get('date', 'N/A')}.")
        chunks.append({"text": clean_text(text), "source": "festividad",
                       "metadata": {"id": fest.get("id"), "type": fest.get("type"), "name": fest.get("name")}})

    for key, s in (data.get("legalTexts", {}) or {}).items():
        chunks.append({"text": clean_text(f"{s.get('title', '')}: {s.get('description', '')}"),
                       "source": "legal", "metadata": {"section": key}})

    return [c for c in chunks if is_usable(c["text"])]


# ----------------------------------------------------------------------
# Servicios (contenido estático de la web)
# ----------------------------------------------------------------------
SERVICIOS = [
    ("Centro de Salud", "Centro de Salud de Ólvega, a 27 km de Ciria. Dirección: Plaza de la Constitución 1, Ólvega. Teléfono: +34 976 645 589. Horario: L-V 08:00-15:00."),
    ("Farmacias", "Farmacias cercanas: Noviercas (Farmacia Sastre Noviercas, Ana María Sastre Raposo, C/ San Antonio 6, +34 975 385 058) y Ólvega (C/ Cervantes 5, +34 976 645 512)."),
    ("Otros servicios", "Comercios en Ólvega, Ágreda y Borobia: Supermercado DIA en Ólvega (Avda. Soria 19) y Ágreda (Pg. Valdemies); Banco Santander en Ólvega (C/ Mayor). Observatorio Astronómico de Borobia (ccborobia.com)."),
    ("Ubicación", "Ciria es un municipio de la provincia de Soria (Castilla y León, España), código postal 42138."),
]


def ingest_services():
    return [{"text": clean_text(f"{n}: {t}"), "source": "servicios", "metadata": {"name": n}}
            for n, t in SERVICIOS]


# ----------------------------------------------------------------------
# Archivos históricos (documentos transcritos y cartografía)
# ----------------------------------------------------------------------
def ingest_historical_documents():
    filepath = os.path.join(PROJECT_DIR, "..", "src", "data", "historicalDocuments.json")
    if not os.path.exists(filepath):
        return []
    try:
        docs = json.load(open(filepath, encoding="utf-8"))
    except Exception as e:
        print(f"  [!] No se pudieron leer los archivos históricos ({e})")
        return []
    chunks = []
    for d in docs:
        title = d.get("title") or "Documento histórico"
        subtitle = d.get("subtitle") or ""
        description = d.get("description") or ""
        facts = "; ".join(
            f"{x.get('label')}: {x.get('value')}" for x in (d.get("destacados") or []) if x.get("label")
        )
        year = d.get("year")
        year_note = f" (datos del año {year}, no actuales)" if year else " (datos históricos, no actuales)"
        text = (
            f"Archivo histórico de Ciria — {title}. {subtitle}. "
            f"Estos datos son históricos{year_note}. {description} {facts}"
        )
        chunks.append({
            "text": clean_text(text),
            "source": "archivo_historico",
            "metadata": {"id": d.get("id"), "title": title, "year": year},
        })
        # Texto completo de los documentos transcritos (Catastro, Madoz...).
        body = d.get("modernText") or d.get("diplomaticText") or ""
        if body:
            prefix = f"[Archivo histórico de Ciria — {title}, {year}] " if year else f"[Archivo histórico de Ciria — {title}] "
            for sc in chunk_text(clean_text(body), "archivo_historico"):
                sc["text"] = prefix + sc["text"]
                sc["metadata"] = {"id": d.get("id"), "title": title, "year": year}
                chunks.append(sc)
    return [c for c in chunks if is_usable(c["text"])]


# ----------------------------------------------------------------------
# Ayuda y Novedades de la web (script prebuild -> assistant/data/help.json)
# ----------------------------------------------------------------------
def ingest_help():
    filepath = os.path.join(PROJECT_DIR, "data/help.json")
    if not os.path.exists(filepath):
        return []
    with open(filepath, encoding="utf-8") as fh:
        data = json.load(fh)
    chunks = []
    for s in data.get("sections", []):
        title = s.get("title") or ""
        body = clean_text(f"Ayuda de la web — {title}: {s.get('text') or ''} {s.get('howto') or ''}")
        chunks.append({"text": body, "source": "ayuda", "metadata": {"section": title}})
    for entry in data.get("changelog", [])[:2]:
        date = entry.get("date")
        for item in entry.get("items", []):
            chunks.append({"text": clean_text(f"Novedad de la web ({date}): {item}"),
                           "source": "novedad", "metadata": {"date": date}})
    return [c for c in chunks if is_usable(c["text"])]


# ----------------------------------------------------------------------
# Fuentes externas
# ----------------------------------------------------------------------
class HTMLTextExtractor(HTMLParser):
    def __init__(self):
        super().__init__()
        self.text = []
        self.skip = {"script", "style", "nav", "footer", "header", "aside", "noscript"}
        self.in_skip = False

    def handle_starttag(self, tag, attrs):
        if tag in self.skip:
            self.in_skip = True

    def handle_endtag(self, tag):
        if tag in self.skip:
            self.in_skip = False
        if tag in ("p", "br", "div", "h1", "h2", "h3", "h4", "li", "tr"):
            self.text.append("\n")

    def handle_data(self, data):
        if not self.in_skip and data.strip():
            self.text.append(data.strip() + " ")

    def get_text(self):
        return clean_text("".join(self.text))


def html_to_text(html):
    ex = HTMLTextExtractor()
    ex.feed(html)
    return ex.get_text()


def scrape_url(url, timeout=20):
    headers = {"User-Agent": "Mozilla/5.0 (compatible; VillaDeCiriaBot/1.0)"}
    try:
        r = _http.get(url, headers=headers, timeout=timeout)
        r.raise_for_status()
    except Exception as e:
        print(f"    [!] Error {url}: {e}")
        return None
    ctype = r.headers.get("Content-Type", "").lower()
    # Solo texto: HTML o texto plano. Se descartan PDF y binarios.
    if "text/html" in ctype or "application/xhtml" in ctype:
        return html_to_text(r.text)
    if ctype.startswith("text/") or "json" in ctype:
        return clean_text(r.text)
    print(f"    [-] Omitida (tipo {ctype or 'desconocido'}): {url}")
    return None


def parse_fuentes_md(filepath):
    entries, current = [], None
    if not os.path.exists(filepath):
        return entries
    with open(filepath, encoding="utf-8") as fh:
        for line in fh:
            line = line.rstrip()
            m = re.match(r'\s*-?\s*url:\s*"([^"]+)"', line)
            if m:
                if current:
                    entries.append(current)
                current = {"url": m.group(1), "type": "web"}
            elif current and line.strip().startswith("tipo:"):
                current["type"] = line.split(":", 1)[1].strip().strip('"')
    if current:
        entries.append(current)
    return entries


def ingest_external_sources():
    filepath = os.path.join(PROJECT_DIR, "docs/FUENTES_EXTERNAS.md")
    entries = parse_fuentes_md(filepath)
    chunks = []
    for e in entries:
        url = e["url"]
        if e.get("type") != "web":
            print(f"    [-] Omitida (no web): {url}")
            continue
        text = scrape_url(url)
        if not text:
            continue
        text = text[:MAX_SOURCE_CHARS]
        source = f"web:{url.split('//')[1].split('/')[0]}" if "//" in url else url
        got = chunk_text(text, source)
        print(f"    {url} -> {len(got)} chunks")
        chunks.extend(got)
    return chunks


# ----------------------------------------------------------------------
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--recreate", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--no-sources", action="store_true")
    args = ap.parse_args()

    lock = open(os.path.join(tempfile.gettempdir(), "villadeciria-reindex.lock"), "w")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        print("Ya hay una reindexación en curso.")
        sys.exit(1)

    print("=" * 60)
    print("  Ingesta de Conocimiento - Villa de Ciria")
    print("=" * 60)

    print("\n[1/5] Colección Qdrant...")
    if args.recreate:
        print("  Se recreará al final, cuando los embeddings estén listos.")
    else:
        create_collection(recreate=False)

    print("\n[2/5] Contenido (Supabase)...")
    chunks = ingest_supabase()
    if chunks:
        print(f"  {len(chunks)} chunks desde Supabase")
    else:
        chunks = ingest_datos_json()
        print(f"  {len(chunks)} chunks desde datos.json (respaldo)")

    print("\n[3/5] Ayuda, servicios y archivos históricos...")
    svc = ingest_services() + ingest_help() + ingest_historical_documents()
    chunks.extend(svc)
    print(f"  {len(svc)} chunks")

    print("\n[4/5] Fuentes externas...")
    if args.no_sources:
        print("  Omitidas")
    else:
        chunks.extend(ingest_external_sources())

    # Filtrar y deduplicar por texto
    seen = set()
    final = []
    for c in chunks:
        key = c["text"][:120]
        if key in seen:
            continue
        seen.add(key)
        final.append(c)

    print(f"\n[5/5] Subiendo {len(final)} chunks...")
    upload_chunks(final, dry_run=args.dry_run, recreate=args.recreate)
    print("\n  Ingesta completada")


if __name__ == "__main__":
    main()
