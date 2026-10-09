#!/usr/bin/env bash
# ============================================================
# Villa de Ciria — despliegue del login unificado (Supabase)
#
#   ./deploy/deploy-auth.sh
#
# NO ejecutar con sudo: pedirá la contraseña para los pasos de Apache.
# ============================================================
set -euo pipefail

REPO="$(cd "$(dirname "$0")/.." && pwd)"
WEB="/var/www/villadeciria.com"
CONF="/etc/apache2/sites-available/villadeciria.com.conf"
SUPABASE_HOST="uqwsknfgbpfzfahpgngh.supabase.co"

if [ "$(id -u)" -eq 0 ]; then
  echo "No ejecutes este script con sudo. Lánzalo con tu usuario: ./deploy/deploy-auth.sh" >&2
  exit 1
fi

echo "==> Publicando ficheros en $WEB"
sudo cp "$REPO/index.html" "$WEB/index.html"
sudo cp "$REPO/css/tailwind-output.css" "$WEB/css/tailwind-output.css"
sudo mkdir -p "$WEB/js/vendor"
sudo cp "$REPO/js/auth.js" "$WEB/js/auth.js"
sudo cp "$REPO/js/vendor/supabase.js" "$WEB/js/vendor/supabase.js"
sudo chown www-data:www-data "$WEB/index.html" "$WEB/css/tailwind-output.css" "$WEB/js/auth.js" "$WEB/js/vendor/supabase.js"

echo "==> CSP: permitir Supabase en connect-src"
if ! grep -q "$SUPABASE_HOST" "$CONF"; then
  sudo sed -i "s|connect-src 'self' https://www.youtube.com https://api.open-meteo.com;|connect-src 'self' https://www.youtube.com https://api.open-meteo.com https://$SUPABASE_HOST wss://$SUPABASE_HOST;|g" "$CONF"
fi
sudo apachectl configtest
sudo systemctl reload apache2

echo "==> Listo. Abre https://villadeciria.com y prueba 'Entrar'."
