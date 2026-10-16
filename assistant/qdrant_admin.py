#!/usr/bin/env python3
"""
Admin CLI para gestionar la base de datos vectorial Qdrant de Villa de Ciria.
Permite ver, buscar, añadir y eliminar documentos.

Uso:
  python3 qdrant_admin.py list                    # Listar todos los documentos
  python3 qdrant_admin.py search "texto"          # Buscar por texto
  python3 qdrant_admin.py view <id>               # Ver documento por ID
  python3 qdrant_admin.py add <source> "<text>"   # Añadir nuevo documento
  python3 qdrant_admin.py delete <id>             # Eliminar documento por ID
  python3 qdrant_admin.py reindex                 # Re-indexar desde datos.json
"""

import json, sys, uuid, urllib.request, urllib.error, re
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent

QDRANT_URL = "http://localhost:6333"
COLLECTION = "villadeciria"
OLLAMA_URL = "http://localhost:11434"

def embedding(text):
    req = urllib.request.Request(
        f"{OLLAMA_URL}/api/embeddings",
        data=json.dumps({"model": "nomic-embed-text", "prompt": text}).encode(),
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read())["embedding"]

def qdrant(method, path, data=None):
    url = f"{QDRANT_URL}/{path}"
    body = json.dumps(data).encode() if data else None
    req = urllib.request.Request(url, data=body,
        headers={"Content-Type": "application/json"},
        method=method)
    with urllib.request.urlopen(req, timeout=10) as r:
        return json.loads(r.read())

def cmd_list():
    offset = None
    count = 0
    while True:
        params = {"limit": 100, "with_payload": True, "with_vector": False}
        if offset:
            params["offset"] = offset
        result = qdrant("POST", f"collections/{COLLECTION}/points/scroll", params)
        points = result.get("result", {}).get("points", [])
        for p in points:
            count += 1
            pid = str(p["id"])
            src = p["payload"].get("source", "?")[:40]
            text = p["payload"].get("text", "")[:80].replace("\n", " ")
            print(f"  {count:>3}. {pid[:8]} | {src:<40} | {text}")
        next_offset = result.get("result", {}).get("next_page_offset")
        if not next_offset:
            break
        offset = next_offset
    print(f"\n  Total: {count} documentos")

def cmd_search(text):
    vec = embedding("search_query: " + text)
    result = qdrant("POST", f"collections/{COLLECTION}/points/search", {
        "vector": vec, "limit": 10, "with_payload": True
    })
    points = result.get("result", [])
    for p in points:
        score = p["score"]
        src = p["payload"].get("source", "?")[:40]
        txt = p["payload"].get("text", "")[:120].replace("\n", " ")
        print(f"  [{score:.3f}] {src:<40} | {txt}")
    if not points:
        print("  (sin resultados)")

def cmd_view(point_id):
    result = qdrant("POST", f"collections/{COLLECTION}/points/scroll", {
        "filter": {"must": [{"has_id": [point_id]}]},
        "limit": 1, "with_payload": True, "with_vector": True
    })
    points = result.get("result", {}).get("points", [])
    if not points:
        print(f"  No encontrado: {point_id}")
        return
    p = points[0]
    print(f"ID:      {p['id']}")
    print(f"Source:  {p['payload'].get('source', 'N/A')}")
    print(f"Vector:  {len(p.get('vector', []))} dims")
    print(f"Texto:\n{p['payload'].get('text', 'N/A')}")

def cmd_add(source, text):
    vec = embedding(text)
    point_id = str(uuid.uuid4())
    qdrant("PUT", f"collections/{COLLECTION}/points", {
        "points": [{"id": point_id, "vector": vec, "payload": {
            "source": source, "text": text, "type": "manual"
        }}]
    })
    print(f"  Añadido: {point_id}")

def cmd_delete(point_id):
    qdrant("POST", f"collections/{COLLECTION}/points/delete", {
        "points": [point_id]
    })
    print(f"  Eliminado: {point_id}")

def cmd_stats():
    try:
        info = qdrant("GET", "collections/{}".format(COLLECTION))
        vc = info.get("result", {}).get("points_count", 0)
        print("  Coleccion: {}".format(COLLECTION))
        print("  Vectores: {}".format(vc))
        print("  Dimension: 768")
        print("  Distancia: Cosine")
    except Exception as e:
        print("  Error: {}".format(e))

def cmd_reindex():
    with open(SCRIPT_DIR / "data/datos.json") as f:
        data = json.load(f)

    qdrant("POST", f"collections/{COLLECTION}/points/delete", {"filter": {}})
    print("  Puntos antiguos eliminados")

    chunks = []
    def add(source, text):
        if text and len(text) > 20:
            chunks.append({"source": source, "text": text.strip()})

    # 1. placeData
    for p in data.get("placeData", []):
        name = p.get("name", "")
        desc = p.get("description", "")
        if desc:
            tags = ", ".join(p.get("tags", []))
            add(f"lugar: {name}", f"{name}: {desc}. Tags: {tags}")
        contacto = p.get("service_contact", "")
        if contacto:
            add(f"servicio: {name}", f"{name}: Contacto: {contacto}")

    # 2. infoData
    for key, section in data.get("infoData", {}).items():
        title = section.get("title", key)
        plain = section.get("description", "")
        if plain:
            paras = [p.strip() for p in plain.split("\n") if len(p.strip()) > 40]
            for p in paras:
                add(f"informacion: {title}", p)

    # 3. activityData
    for a in data.get("activityData", []):
        name = a.get("name", "")
        desc = a.get("description", "")
        tipo = a.get("type", "")
        extra = []
        if a.get("difficulty"): extra.append(f"Dificultad: {a['difficulty']}")
        if a.get("altitud"): extra.append(f"Altitud: {a['altitud']}")
        extra_str = ". " + ". ".join(extra) if extra else ""
        add(f"actividad: {name}", f"{name}: {desc}. Tipo: {tipo}{extra_str}")

    # 4. festData
    for f_item in data.get("festData", []):
        name = f_item.get("name", "")
        desc = f_item.get("description", "")
        fechas = f_item.get("date", "")
        lugar = f_item.get("place", "")
        extra_parts = []
        if fechas: extra_parts.append(f"Fechas: {fechas}")
        if lugar: extra_parts.append(f"Lugar: {lugar}")
        extra_str = ". " + ". ".join(extra_parts) if extra_parts else ""
        add(f"festividad: {name}", f"{name}: {desc}{extra_str}")

    points = []
    for chunk in chunks:
        vec = embedding(chunk["text"])
        points.append({"id": str(uuid.uuid4()), "vector": vec, "payload": {"source": chunk["source"], "text": chunk["text"], "type": "datos.json"}})
        if len(points) >= 20:
            qdrant("PUT", f"collections/{COLLECTION}/points", {"points": points})
            points = []
    if points:
        qdrant("PUT", f"collections/{COLLECTION}/points", {"points": points})

    print(f"  Re-indexados {len(chunks)} chunks")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    cmd = sys.argv[1]
    args = sys.argv[2:]
    cmds = {
        "list": cmd_list,
        "search": lambda: cmd_search(" ".join(args)),
        "view": lambda: cmd_view(args[0]) if args else print("Uso: view <id>"),
        "add": lambda: cmd_add(args[0], " ".join(args[1:])) if len(args) >= 2 else print("Uso: add <source> \"<text>\""),
        "delete": lambda: cmd_delete(args[0]) if args else print("Uso: delete <id>"),
        "reindex": cmd_reindex,
        "ingest": lambda: __import__('subprocess').run([__import__('sys').executable, str(SCRIPT_DIR / "ingest_knowledge.py")]),
        "stats": cmd_stats,
    }
    if cmd in cmds:
        cmds[cmd]()
    else:
        print(f"Comando desconocido: {cmd}\nComandos: list, search, view, add, delete, reindex, ingest, stats")
