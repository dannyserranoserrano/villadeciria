#!/usr/bin/env bash
# ============================================================
# Instala/actualiza el servicio del asistente IA (chat-api).
#
#   ./deploy/publish-ai.sh          # produccion (chat-api, :8099)
#   ./deploy/publish-ai.sh test     # test       (chat-api-test, :8199)
#
# El asistente corre directamente desde el repo (assistant/), con sus
# variables en assistant/.env (gitignored). NO ejecutar con sudo.
# ============================================================
set -euo pipefail

REPO="$(cd "$(dirname "$0")/.." && pwd)"
TARGET="${1:-prod}"

case "$TARGET" in
  prod)           UNIT="chat-api";        PORT="8099" ;;
  test|staging)   UNIT="chat-api-test";   PORT="8199" ;;
  *) echo "Uso: $0 [prod|test]" >&2; exit 1 ;;
esac

if [ "$(id -u)" -eq 0 ]; then
  echo "No ejecutes con sudo. Lánzalo con tu usuario: $0 $TARGET" >&2
  exit 1
fi

if [ ! -f "$REPO/assistant/.env" ]; then
  echo "Falta $REPO/assistant/.env (cópialo de assistant/.env.example)" >&2
  exit 1
fi

echo "==> Instalando $UNIT (puerto $PORT)"
sudo cp "$REPO/deploy/$UNIT.service" "/etc/systemd/system/$UNIT.service"
sudo systemctl daemon-reload
sudo systemctl enable "$UNIT" >/dev/null
sudo systemctl restart "$UNIT"
sleep 2
systemctl --no-pager --lines=0 status "$UNIT" || true

echo "==> Prueba: curl -s -X POST http://127.0.0.1:$PORT/ -H 'Content-Type: application/json' -d '{\"pregunta\":\"¿Qué ver en Ciria?\"}'"
