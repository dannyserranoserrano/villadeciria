#!/usr/bin/env python3
"""
Optimizador de imágenes para Villa de Ciria.

1. Escanea subcarpetas (excepto thumbnails/) y convierte a WebP
   cualquier imagen en formato JPG, JPEG, PNG, GIF, BMP, TIFF.
2. Genera thumbnails (180px ancho, ratio original) en thumbnails/<categoria>/
   para las imágenes que no tengan thumbnail correspondiente.

Uso:
    python3 assets/images/optimize_images.py
"""

import os
from PIL import Image

IMAGES_DIR = os.path.dirname(os.path.abspath(__file__))
THUMBNAILS_DIR = os.path.join(IMAGES_DIR, "thumbnails")
MAX_THUMB_WIDTH = 180

EXT_CONVERTIBLES = {'.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.tif'}
EXT_VIDEO = {'.mov', '.mp4', '.avi', '.mkv'}
SKIP_DIRS = {'thumbnails'}
SKIP_FILES = {'.ds_store', 'thumbs.db'}


def to_webp(src_path: str) -> bool:
    ext = os.path.splitext(src_path)[1].lower()
    if ext not in EXT_CONVERTIBLES:
        return False
    dst = os.path.splitext(src_path)[0] + ".webp"
    if os.path.exists(dst):
        print(f"  ↻ Ya existe: {dst}")
        return False
    try:
        img = Image.open(src_path).convert("RGB")
        img.save(dst, "WEBP", quality=80)
        os.remove(src_path)
        print(f"  ✓ Convertido: {src_path} → {os.path.basename(dst)}")
        return True
    except Exception as e:
        print(f"  ✗ Error al convertir {src_path}: {e}")
        return False


def create_thumbnail(src_path: str, dst_path: str) -> bool:
    if os.path.exists(dst_path):
        return False
    os.makedirs(os.path.dirname(dst_path), exist_ok=True)
    try:
        img = Image.open(src_path)
        w, h = img.size
        if w <= MAX_THUMB_WIDTH:
            new_size = (w, h)
            img.save(dst_path, "WEBP", quality=75)
        else:
            ratio = MAX_THUMB_WIDTH / w
            new_size = (MAX_THUMB_WIDTH, int(h * ratio))
            img.thumbnail(new_size, Image.LANCZOS)
            img.save(dst_path, "WEBP", quality=75)
        print(f"  ✓ Thumbnail: {os.path.basename(dst_path)} ({new_size[0]}×{new_size[1]})")
        return True
    except Exception as e:
        print(f"  ✗ Error thumbnail {src_path}: {e}")
        return False


def main():
    convertidos = 0
    thumbnails_creados = 0

    for entry in sorted(os.listdir(IMAGES_DIR)):
        category_dir = os.path.join(IMAGES_DIR, entry)
        if entry in SKIP_DIRS:
            continue
        if not os.path.isdir(category_dir):
            continue

        print(f"\n📁 {entry}/")

        for root, dirs, files in os.walk(category_dir):
            dirs[:] = [d for d in dirs if d.lower() not in SKIP_DIRS]

            for fname in sorted(files):
                if fname.lower() in SKIP_FILES or fname.startswith("."):
                    continue
                fpath = os.path.join(root, fname)
                ext = os.path.splitext(fname)[1].lower()

                if ext in EXT_VIDEO:
                    continue

                # --- Paso 1: convertir a WebP ---
                if ext in EXT_CONVERTIBLES:
                    if to_webp(fpath):
                        convertidos += 1
                        fname = os.path.splitext(fname)[0] + ".webp"
                        fpath = os.path.join(root, fname)

                # --- Paso 2: crear thumbnail si no existe ---
                if ext == ".webp" or os.path.splitext(fname)[1].lower() == ".webp":
                    rel = os.path.relpath(root, IMAGES_DIR)
                    thumb_dir = os.path.join(THUMBNAILS_DIR, rel)
                    thumb_path = os.path.join(thumb_dir, fname)
                    if create_thumbnail(fpath, thumb_path):
                        thumbnails_creados += 1

    print(f"\n{'='*50}")
    print(f"Resumen:")
    print(f"  Imágenes convertidas a WebP: {convertidos}")
    print(f"  Thumbnails creados:         {thumbnails_creados}")
    print(f"{'='*50}")


if __name__ == "__main__":
    main()
