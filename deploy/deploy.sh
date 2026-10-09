#!/usr/bin/env bash
# ============================================================
# VilladeciriaWeb — despliegue de PRUEBAS (nueva.villadeciria.com)
#   ./deploy/deploy.sh
# NO ejecutar con sudo (pide sudo para los pasos de Apache/systemd).
# ============================================================
set -euo pipefail

REPO="$(cd "$(dirname "$0")/.." && pwd)"
WEB="/var/www/villadeciria-nueva"
DOMAIN="nueva.villadeciria.com"

if [ "$(id -u)" -eq 0 ]; then
  echo "No ejecutes con sudo. Lánzalo con tu usuario: ./deploy/deploy.sh" >&2
  exit 1
fi

echo "==> Compilando"
cd "$REPO"
rm -rf dist
npm run build

echo "==> Servicio de medios (R2)"
cd "$REPO/media-service"
[ -d node_modules ] || npm install
sudo cp "$REPO/deploy/villadeciria-media.service" /etc/systemd/system/villadeciria-media.service
sudo systemctl daemon-reload
sudo systemctl enable villadeciria-media >/dev/null
sudo systemctl restart villadeciria-media

echo "==> Publicando web en $WEB"
sudo mkdir -p "$WEB"
sudo rsync -a --delete "$REPO/dist/" "$WEB/"
sudo chown -R www-data:www-data "$WEB"

echo "==> Vhost HTTP"
sudo cp "$REPO/deploy/nueva-http.conf" /etc/apache2/sites-available/nueva.conf
sudo a2ensite nueva >/dev/null
sudo apachectl configtest
sudo systemctl reload apache2

echo "==> Certificado TLS"
if ! sudo test -d "/etc/letsencrypt/live/$DOMAIN"; then
  sudo certbot --apache -d "$DOMAIN" --non-interactive --agree-tos --redirect || {
    echo "Certbot automático falló. Ejecuta: sudo certbot --apache -d $DOMAIN"; }
fi

echo "==> Vhost HTTPS"
if sudo test -d "/etc/letsencrypt/live/$DOMAIN"; then
  sudo cp "$REPO/deploy/nueva-le-ssl.conf" /etc/apache2/sites-available/nueva-le-ssl.conf
  sudo a2ensite nueva-le-ssl >/dev/null
  sudo apachectl configtest
  sudo systemctl reload apache2
fi

echo "==> Listo: https://$DOMAIN"
