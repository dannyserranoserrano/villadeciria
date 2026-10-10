#!/usr/bin/env bash
# ============================================================
# Endurecimiento del servidor — Villa de Ciria
#   sudo ./deploy/hardening.sh
#
# - Ollama: escuchar solo en 127.0.0.1
# - PostgreSQL: listen_addresses = 'localhost'
# - ufw: permitir solo 22/80/443 (añade reglas; no cambia la política por defecto)
#
# Qdrant y n8n ya se bindearon a 127.0.0.1 (ver docs/SEGURIDAD.md).
# ============================================================
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
  echo "Ejecuta con sudo: sudo ./deploy/hardening.sh" >&2
  exit 1
fi

echo "==> Ollama -> 127.0.0.1"
mkdir -p /etc/systemd/system/ollama.service.d
printf '[Service]\nEnvironment="OLLAMA_HOST=127.0.0.1"\n' > /etc/systemd/system/ollama.service.d/override.conf
systemctl daemon-reload
systemctl restart ollama || true

echo "==> PostgreSQL -> localhost"
PGCONF=$(sudo -u postgres psql -tAc "show config_file" 2>/dev/null || echo "/var/lib/postgresql/data/postgresql.conf")
if [ -n "$PGCONF" ] && [ -f "$PGCONF" ]; then
  sed -i "s/^#\?listen_addresses.*/listen_addresses = 'localhost'/" "$PGCONF"
  systemctl restart postgresql || true
else
  echo "  [!] No encontré postgresql.conf; revísalo a mano."
fi

echo "==> Firewall (ufw): permitir 22/80/443"
ufw allow 22/tcp >/dev/null || true
ufw allow 80/tcp >/dev/null || true
ufw allow 443/tcp >/dev/null || true
ufw status verbose | head -20

echo "==> Hecho. Comprueba:"
echo "  ss -tlnp | grep -E ':11434|:5432'   # deben escuchar en 127.0.0.1"
