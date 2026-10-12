#!/usr/bin/env bash
# ============================================================
# Protege n8n: bloquea el acceso EXTERNO a los webhooks (/webhook).
# El respaldo del chat se llama ahora desde el media-service (127.0.0.1),
# así que el webhook no necesita ser público. El editor de n8n sigue igual
# (usa /rest y /webhook-test).
#   ./deploy/n8n-protect.sh
# ============================================================
set -euo pipefail

VHOST="/etc/apache2/sites-available/zzz-n8n-le-ssl.conf"

if [ "$(id -u)" -eq 0 ]; then
  echo "No ejecutes con sudo. Lánzalo con tu usuario: ./deploy/n8n-protect.sh" >&2
  exit 1
fi

if [ ! -f "$VHOST" ]; then
  echo "No existe $VHOST" >&2
  exit 1
fi

if grep -q 'Location "/webhook"' "$VHOST"; then
  echo "La protección de /webhook ya está aplicada."
else
  echo "==> Copia de seguridad ($VHOST.bak.n8nprotect)"
  sudo cp "$VHOST" "$VHOST.bak.n8nprotect"
  echo "==> Añadiendo bloqueo de /webhook"
  sudo python3 - "$VHOST" <<'PY'
import sys

path = sys.argv[1]
block = (
    '    # Webhooks solo accesibles desde el propio servidor (media-service).\n'
    '    <Location "/webhook">\n'
    '        Require all denied\n'
    '    </Location>\n'
)
with open(path) as f:
    content = f.read()
marker = "</VirtualHost>"
idx = content.rfind(marker)
if idx == -1:
    sys.exit("No se encontró </VirtualHost> en el vhost")
with open(path, "w") as f:
    f.write(content[:idx] + block + content[idx:])
PY
fi

echo "==> Comprobando configuración de Apache"
sudo apachectl configtest

echo "==> Recargando Apache"
sudo systemctl reload apache2

echo "==> Listo. Comprueba que desde fuera da 403:"
echo "    curl -s -o /dev/null -w '%{http_code}\\n' -X POST https://n8n.villadeciria.com/webhook/villa-chat"
