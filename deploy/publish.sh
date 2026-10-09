#!/usr/bin/env bash
# Publica solo la web (build + copia) en el entorno de pruebas.
# Para iterar en diseño/estilos sin reinstalar servicios ni vhosts.
#   ./deploy/publish.sh
set -euo pipefail

REPO="$(cd "$(dirname "$0")/.." && pwd)"
WEB="/var/www/villadeciria-nueva"

if [ "$(id -u)" -eq 0 ]; then
  echo "No ejecutes con sudo. Lánzalo con tu usuario: ./deploy/publish.sh" >&2
  exit 1
fi

cd "$REPO"
rm -rf dist
npm run build
sudo rsync -a --delete "$REPO/dist/" "$WEB/"
sudo chown -R www-data:www-data "$WEB"
echo "==> Publicado en https://nueva.villadeciria.com"
