#!/usr/bin/env bash
# Wrapper root-owned para publicar la web desde el bot de Telegram.
# Se instala en /usr/local/sbin/villadeciria-publish (root:root 755); la regla
# sudoers solo autoriza este binario, NO scripts escribibles del repositorio.
#
# El build se ejecuta como el usuario dueño del repo; el único paso como root
# es copiar los ficheros estáticos ya compilados a /var/www.
set -euo pipefail

REPO="/home/chronosdrift01/Documents/github/VilladeciriaWeb"
OWNER="chronosdrift01"
WEB="/var/www/villadeciria-web"

echo "==> Compilando como $OWNER"
runuser -u "$OWNER" -- env HOME="/home/$OWNER" PATH="/usr/local/bin:/usr/bin:/bin" \
  /bin/bash -lc "cd '$REPO' && npm run build"

echo "==> Limpiando enlaces simbólicos y .htaccess del build"
find "$REPO/dist" -type l -delete
find "$REPO/dist" -name '.htaccess' -delete

echo "==> Publicando en $WEB"
rsync -a --delete --safe-links --chmod=D755,F644 "$REPO/dist/" "$WEB/"
chown -R www-data:www-data "$WEB"
echo "==> Web publicada: https://villadeciria.com"
