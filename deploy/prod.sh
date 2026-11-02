#!/usr/bin/env bash
# ============================================================
# VilladeciriaWeb — despliegue en PRODUCCIÓN (villadeciria.com)
#   ./deploy/prod.sh
# NO ejecutar con sudo (pide sudo para los pasos de Apache/systemd).
#
# - Publica la SPA en /var/www/villadeciria-web
# - Sustituye el vhost principal (DocumentRoot -> SPA + proxies + CSP)
# - Redirige kedamos.villadeciria.com -> villadeciria.com/eventos
# - Guarda copias .bak de los vhosts anteriores
# ============================================================
set -euo pipefail

REPO="$(cd "$(dirname "$0")/.." && pwd)"
chmod +x "$REPO"/deploy/*.sh 2>/dev/null || true
WEB="/var/www/villadeciria-web"
SITES="/etc/apache2/sites-available"

if [ "$(id -u)" -eq 0 ] && [ "${ALLOW_ROOT:-0}" != "1" ]; then
  echo "No ejecutes con sudo. Lánzalo con tu usuario: ./deploy/prod.sh" >&2
  exit 1
fi

# Si lo lanza el bot con sudo, compila como el usuario dueño del repo para que
# dist/ y node_modules/ no queden propiedad de root.
run_as_owner() {
  if [ "$(id -u)" -eq 0 ] && [ -n "${SUDO_USER:-}" ]; then
    sudo -H -u "$SUDO_USER" --preserve-env=PATH "$@"
  else
    "$@"
  fi
}

echo "==> Compilando"
cd "$REPO"
rm -rf dist
run_as_owner npm run build

echo "==> Publicando en $WEB"
sudo mkdir -p "$WEB"
# No publicar enlaces simbólicos ni .htaccess que puedan saltarse el vhost.
find "$REPO/dist" -type l -delete
find "$REPO/dist" -name '.htaccess' -delete
sudo rsync -a --delete --safe-links --chmod=D755,F644 "$REPO/dist/" "$WEB/"
sudo chown -R www-data:www-data "$WEB"

echo "==> Servicio de medios (R2)"
sudo cp "$REPO/deploy/villadeciria-media.service" /etc/systemd/system/villadeciria-media.service
sudo systemctl daemon-reload
sudo systemctl enable villadeciria-media >/dev/null
sudo systemctl restart villadeciria-media

echo "==> Avisos automáticos de eventos (timer cada 2 min)"
sudo cp "$REPO/deploy/villadeciria-notify.service" /etc/systemd/system/villadeciria-notify.service
sudo cp "$REPO/deploy/villadeciria-notify.timer" /etc/systemd/system/villadeciria-notify.timer
sudo systemctl daemon-reload
sudo systemctl enable --now villadeciria-notify.timer

echo "==> Reindexado diario del asistente (timer)"
sudo cp "$REPO/deploy/villadeciria-reindex.service" /etc/systemd/system/villadeciria-reindex.service
sudo cp "$REPO/deploy/villadeciria-reindex.timer" /etc/systemd/system/villadeciria-reindex.timer
sudo systemctl daemon-reload
sudo systemctl enable --now villadeciria-reindex.timer

echo "==> Bot de operaciones por Telegram"
sudo cp "$REPO/deploy/villadeciria-telegram.service" /etc/systemd/system/villadeciria-telegram.service
sudo systemctl daemon-reload
sudo systemctl enable --now villadeciria-telegram

echo "==> Matomo: sacar de la raíz vieja"
if [ -d /var/www/villadeciria.com/matomo ] && [ ! -e /var/www/matomo ]; then
  sudo mv /var/www/villadeciria.com/matomo /var/www/matomo
fi

echo "==> Retirar la raíz vieja (ya no la usa nada)"
if [ -d /var/www/matomo ] && [ -d /var/www/villadeciria.com ]; then
  sudo rm -rf /var/www/villadeciria.com
fi

echo "==> Vhost principal de villadeciria.com (con copia .bak)"
sudo cp "$SITES/villadeciria.com.conf" "$SITES/villadeciria.com.conf.bak.prod" 2>/dev/null || true
sudo cp "$REPO/deploy/villadeciria.com.conf" "$SITES/villadeciria.com.conf"

echo "==> Redirección de kedamos.villadeciria.com"
sudo cp "$SITES/kedamos.conf" "$SITES/kedamos.conf.bak.prod" 2>/dev/null || true
sudo cp "$SITES/kedamos-le-ssl.conf" "$SITES/kedamos-le-ssl.conf.bak.prod" 2>/dev/null || true
sudo cp "$REPO/deploy/kedamos-redirect.conf" "$SITES/kedamos.conf"
sudo cp "$REPO/deploy/kedamos-redirect-le-ssl.conf" "$SITES/kedamos-le-ssl.conf"

echo "==> Silenciar aviso del vhost por defecto"
sudo mkdir -p /var/www/html

echo "==> Aplicando configuración de Apache"
sudo apachectl configtest
sudo systemctl reload apache2

echo "==> Desplegando también en el entorno de TEST (deploy.sh)"
"$REPO/deploy/deploy.sh"

echo "==> Listo: https://villadeciria.com"
