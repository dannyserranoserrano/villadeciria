#!/usr/bin/env python3
import argparse
import glob
import hashlib
import json
import os
import sys
import re
from pathlib import Path
from html.parser import HTMLParser

import requests

OLLAMA_URL = "http://localhost:11434"
QDRANT_URL = "http://localhost:6333"
COLLECTION = "villadeciria"
EMBED_MODEL = "nomic-embed-text"
EMBED_DIM = 768
PROJECT_DIR = "/var/www/villadeciria.com"
MAX_CHUNK_LENGTH = 500

_http_session = requests.Session()


def get_embedding(text):
    resp = _http_session.post(f"{OLLAMA_URL}/api/embeddings", json={
        "model": EMBED_MODEL, "prompt": text
    }, timeout=30)
    resp.raise_for_status()
    return resp.json()["embedding"]


def chunk_text(text, source, max_len=MAX_CHUNK_LENGTH):
    chunks = []
    paragraphs = text.split('\n\n')
    for para in paragraphs:
        para = para.strip()
        if len(para) < 20:
            continue
        if len(para) <= max_len:
            chunks.append({"text": para, "source": source})
        else:
            sentences = para.replace('. ', '.\n').split('\n')
            buffer = ""
            for sentence in sentences:
                sentence = sentence.strip()
                if not sentence:
                    continue
                if len(buffer) + len(sentence) + 1 > max_len and buffer:
                    chunks.append({"text": buffer.strip(), "source": source})
                    buffer = sentence
                else:
                    buffer += (" " if buffer else "") + sentence
            if buffer:
                chunks.append({"text": buffer.strip(), "source": source})
    return chunks


def ingest_datos_json():
    filepath = os.path.join(PROJECT_DIR, "data/datos.json")
    if not os.path.exists(filepath):
        print(f"  [!] datos.json no encontrado en {filepath}")
        return []
    with open(filepath, "r", encoding="utf-8") as f:
        data = json.load(f)

    chunks = []

    for poi in data.get("placeData", []):
        text = f"{poi['name']}: {poi['description']}"
        chunks.append({
            "text": text,
            "source": "punto_interes",
            "metadata": {"id": poi["id"], "tags": poi.get("tags", []), "name": poi["name"]}
        })

    for key in ["historia", "arquitectura", "gastronomia"]:
        section = data.get("infoData", {}).get(key)
        if not section:
            continue
        for subchunk in chunk_text(section["description"], key):
            subchunk["metadata"] = {"section": key, "title": section["title"]}
            chunks.append(subchunk)

    for act in data.get("activityData", []):
        text = f"{act['name']}: {act['description']} Dificultad: {act.get('difficulty', 'N/A')}. Temporada: {act.get('season', 'Todo el ano')}."
        chunks.append({
            "text": text,
            "source": "actividad",
            "metadata": {"id": act["id"], "type": act["type"], "name": act["name"]}
        })

    for fest in data.get("festData", []):
        text = f"{fest['name']}: {fest['description']} Lugar: {fest.get('place', 'N/A')}. Fecha: {fest.get('date', 'N/A')}."
        chunks.append({
            "text": text,
            "source": "festividad",
            "metadata": {"id": fest["id"], "type": fest["type"], "name": fest["name"]}
        })

    return chunks


def create_collection():
    exists = False
    try:
        resp = requests.get(f"{QDRANT_URL}/collections/{COLLECTION}", timeout=5)
        if resp.status_code == 200:
            exists = True
    except requests.RequestException:
        pass

    if exists:
        points_count = requests.get(
            f"{QDRANT_URL}/collections/{COLLECTION}"
        ).json()["result"]["points_count"]
        print(f"  Coleccion '{COLLECTION}' existe ({points_count} vectores)")
        return points_count

    print(f"  Creando coleccion '{COLLECTION}'...")
    payload = {
        "name": COLLECTION,
        "vectors": {
            "size": EMBED_DIM,
            "distance": "Cosine"
        }
    }
    resp = requests.put(f"{QDRANT_URL}/collections/{COLLECTION}", json=payload, timeout=10)
    if resp.status_code not in (200, 201):
        print(f"  [!] Error creando coleccion: {resp.text}")
        return 0
    print(f"  Coleccion '{COLLECTION}' creada")
    return 0


def recreate_collection():
    print(f"  Eliminando coleccion '{COLLECTION}'...")
    try:
        requests.delete(f"{QDRANT_URL}/collections/{COLLECTION}", timeout=10)
    except requests.RequestException:
        pass
    return create_collection()


def build_point_id(text, source):
    raw = f"{source}:{text[:100]}"
    return hashlib.md5(raw.encode()).hexdigest()


def upload_chunks(chunks, dry_run=False):
    if not chunks:
        print("  No hay chunks para subir")
        return

    print(f"  Generando embeddings para {len(chunks)} chunks...")
    points = []
    errors = 0
    for i, chunk in enumerate(chunks):
        try:
            embedding = get_embedding(chunk["text"])
            point_id = build_point_id(chunk["text"], chunk["source"])
            points.append({
                "id": point_id,
                "vector": embedding,
                "payload": {
                    "text": chunk["text"],
                    "source": chunk["source"],
                    "metadata": json.dumps(chunk.get("metadata", {}), ensure_ascii=False)
                }
            })
        except Exception as e:
            errors += 1
            if errors <= 3:
                print(f"    [!] Error chunk {i}: {e}")

        if (i + 1) % 20 == 0:
            print(f"    Procesados {i + 1}/{len(chunks)}...")

    if dry_run:
        print(f"\n  [DRY RUN] Se subirian {len(points)} puntos a Qdrant")
        return

    if not points:
        print("  No hay puntos para insertar")
        return

    batch_size = 100
    for i in range(0, len(points), batch_size):
        batch = points[i:i + batch_size]
        try:
            resp = requests.put(
                f"{QDRANT_URL}/collections/{COLLECTION}/points",
                json={"points": batch},
                timeout=60
            )
            if resp.status_code not in (200, 201):
                print(f"    [!] Error insertando batch {i}: {resp.text}")
            else:
                status = resp.json().get("status", "ok")
                print(f"    Batch {i // batch_size + 1}/{(len(points)-1)//batch_size + 1}: {len(batch)} puntos ({status})")
        except Exception as e:
            print(f"    [!] Error en batch {i}: {e}")

    try:
        info = requests.get(f"{QDRANT_URL}/collections/{COLLECTION}", timeout=5).json()
        total = info["result"]["points_count"]
        print(f"\n  Total en coleccion: {total} vectores")
    except Exception as e:
        print(f"  [!] Error verificando: {e}")


class HTMLTextExtractor(HTMLParser):
    def __init__(self):
        super().__init__()
        self.text = []
        self.skip_tags = {'script', 'style', 'nav', 'footer', 'header', 'aside', 'noscript'}
        self.in_skip = False

    def handle_starttag(self, tag, attrs):
        if tag in self.skip_tags:
            self.in_skip = True

    def handle_endtag(self, tag):
        if tag in self.skip_tags:
            self.in_skip = False
        if tag in ('p', 'br', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'tr', 'blockquote'):
            self.text.append('\n')

    def handle_data(self, data):
        if not self.in_skip:
            stripped = data.strip()
            if stripped:
                self.text.append(stripped + ' ')

    def get_text(self):
        result = ''.join(self.text)
        result = re.sub(r'[ \t]+', ' ', result)
        result = re.sub(r'\n{3,}', '\n\n', result)
        return result.strip()


def html_to_text(html):
    extractor = HTMLTextExtractor()
    extractor.feed(html)
    return extractor.get_text()


def scrape_url(url, timeout=20):
    headers = {
        'User-Agent': 'Mozilla/5.0 (compatible; VillaDeCiriaBot/1.0; +https://www.villadeciria.com)'
    }
    try:
        resp = requests.get(url, headers=headers, timeout=timeout)
        resp.raise_for_status()
        content_type = resp.headers.get('Content-Type', '')
        if 'text/html' in content_type:
            text = html_to_text(resp.text)
        else:
            text = resp.text
        return text
    except Exception as e:
        print(f"    [!] Error scraping {url}: {e}")
        return None


def parse_fuentes_md(filepath):
    entries = []
    current = None
    with open(filepath, 'r', encoding='utf-8') as f:
        for line in f:
            line = line.rstrip()
            if line.startswith('- url: "'):
                url = line.split('"')[1]
                if '...' in url:
                    continue
                if current:
                    entries.append(current)
                current = {'url': url, 'type': 'web', 'tags': []}
            elif current and line.startswith('  tipo: '):
                current['type'] = line.split(': ', 1)[1].strip().strip('"')
            elif current and line.startswith('  etiquetas: '):
                tags_str = line.split(': ', 1)[1].strip()
                tags = re.findall(r'[\w]+', tags_str)
                current['tags'] = tags
        if current:
            entries.append(current)
    return entries


def ingest_external_sources():
    filepath = os.path.join(PROJECT_DIR, "docs/FUENTES_EXTERNAS.md")
    if not os.path.exists(filepath):
        print("  [!] FUENTES_EXTERNAS.md no encontrado")
        return []

    entries = parse_fuentes_md(filepath)
    if not entries:
        print("  [!] No se encontraron entradas en FUENTES_EXTERNAS.md")
        return []

    chunks = []
    for entry in entries:
        url = entry['url']
        tags = entry.get('tags', [])
        tags_str = ', '.join(tags) if tags else ''
        print(f"  Procesando: {url}")
        text = scrape_url(url)
        if not text:
            continue
        text = re.sub(r'[ \t]+', ' ', text)
        source = f"web:{url.split('//')[1].split('/')[0]}" if '//' in url else f"web:{url}"
        for subchunk in chunk_text(text, source):
            subchunk["metadata"] = {
                "url": url,
                "tags": tags,
                "type": entry.get('type', 'web')
            }
            chunks.append(subchunk)
    return chunks


def main():
    parser = argparse.ArgumentParser(description="Ingesta de conocimiento para Villa de Ciria")
    parser.add_argument("--recreate", action="store_true", help="Elimina y recrea la coleccion")
    parser.add_argument("--dry-run", action="store_true", help="Solo muestra lo que se ingeriria")
    parser.add_argument("--no-sources", action="store_true", help="No incluir fuentes externas")
    args = parser.parse_args()

    print("=" * 60)
    print("  Ingesta de Conocimiento - Villa de Ciria")
    print("=" * 60)

    print("\n[1/5] Preparando coleccion Qdrant...")
    if args.recreate:
        recreate_collection()
    else:
        create_collection()

    print("\n[2/5] Cargando datos desde datos.json...")
    chunks = ingest_datos_json()
    print(f"  {len(chunks)} chunks desde datos.json")

    print("\n[3/5] Cargando datos desde fuentes externas...")
    if not args.no_sources:
        ext_chunks = ingest_external_sources()
        chunks.extend(ext_chunks)
        print(f"  {len(ext_chunks)} chunks desde fuentes externas")
    else:
        print("  Fuentes externas omitidas")

    print(f"\n[4/5] Subiendo {len(chunks)} chunks a Qdrant...")
    upload_chunks(chunks, dry_run=args.dry_run)

    print("\n" + "=" * 60)
    print("  Ingesta completada")
    print("=" * 60)


if __name__ == "__main__":
    main()
