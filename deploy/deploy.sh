#!/usr/bin/env bash
# ============================================================
# VilladeciriaWeb — despliegue de TEST (test.villadeciria.com)
#   ./deploy/deploy.sh
# NO ejecutar con sudo (pide sudo para los pasos de Apache/systemd).
# ============================================================
set -euo pipefail

REPO="$(cd "$(dirname "$0")/.." && pwd)"
WEB="/var/www/villadeciria-test"
DOMAIN="test.villadeciria.com"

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
# Migración del nombre antiguo, si venía de /var/www/villadeciria-nueva
[ -d /var/www/villadeciria-nueva ] && [ ! -d "$WEB" ] && sudo mv /var/www/villadeciria-nueva "$WEB" || true
sudo mkdir -p "$WEB"
sudo rsync -a --delete "$REPO/dist/" "$WEB/"
sudo chown -R www-data:www-data "$WEB"

echo "==> Vhost HTTP"
sudo cp "$REPO/deploy/test-http.conf" /etc/apache2/sites-available/test.conf
sudo a2ensite test >/dev/null

echo "==> Redirección del nombre antiguo (nueva -> test)"
sudo cp "$REPO/deploy/nueva-redirect.conf" /etc/apache2/sites-available/nueva-redirect.conf
sudo a2ensite nueva-redirect >/dev/null
if sudo test -d "/etc/letsencrypt/live/nueva.villadeciria.com"; then
  sudo cp "$REPO/deploy/nueva-redirect-le-ssl.conf" /etc/apache2/sites-available/nueva-redirect-le-ssl.conf
  sudo a2ensite nueva-redirect-le-ssl >/dev/null
fi
# Quita los vhosts completos del nombre antiguo
sudo a2dissite nueva nueva-le-ssl 2>/dev/null || true
sudo rm -f /etc/apache2/sites-available/nueva.conf /etc/apache2/sites-available/nueva-le-ssl.conf

sudo apachectl configtest
sudo systemctl reload apache2

echo "==> Certificado TLS"
if ! sudo test -d "/etc/letsencrypt/live/$DOMAIN"; then
  sudo certbot --apache -d "$DOMAIN" --non-interactive --agree-tos --redirect || {
    echo "Certbot automático falló. Ejecuta: sudo certbot --apache -d $DOMAIN"; }
fi

echo "==> Vhost HTTPS"
if sudo test -d "/etc/letsencrypt/live/$DOMAIN"; then
  sudo cp "$REPO/deploy/test-le-ssl.conf" /etc/apache2/sites-available/test-le-ssl.conf
  sudo a2ensite test-le-ssl >/dev/null
  sudo apachectl configtest
  sudo systemctl reload apache2
fi

echo "==> Listo: https://$DOMAIN"
