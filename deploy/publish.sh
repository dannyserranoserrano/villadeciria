#!/usr/bin/env bash
# Publica solo la web (build + copia) en el entorno de pruebas.
# Para iterar en diseño/estilos sin reinstalar servicios ni vhosts.
#   ./deploy/publish.sh
set -euo pipefail

REPO="$(cd "$(dirname "$0")/.." && pwd)"
WEB="/var/www/villadeciria-web"

# Los scripts pueden perder el bit de ejecución al clonar/copiar: lo restauramos.
chmod +x "$REPO"/deploy/*.sh 2>/dev/null || true

if [ "$(id -u)" -eq 0 ]; then
  echo "No ejecutes con sudo. Lánzalo con tu usuario: ./deploy/publish.sh" >&2
  exit 1
fi

cd "$REPO"
rm -rf dist
npm run build
# No publicar enlaces simbólicos ni .htaccess que puedan saltarse el vhost.
find "$REPO/dist" -type l -delete
find "$REPO/dist" -name '.htaccess' -delete
sudo rsync -a --delete --safe-links --chmod=D755,F644 "$REPO/dist/" "$WEB/"
sudo chown -R www-data:www-data "$WEB"
echo "==> Publicado en https://villadeciria.com"

echo "==> Reiniciando servicios"
sudo systemctl restart villadeciria-media villadeciria-telegram 2>/dev/null || true
echo "==> Listo"
