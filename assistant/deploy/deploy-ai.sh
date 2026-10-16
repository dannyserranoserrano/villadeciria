#!/usr/bin/env bash
# Actualiza el asistente IA (chat + ingesta) en el servidor y reinicia el servicio.
#   ./deploy/deploy-ai.sh
set -euo pipefail

REPO="$(cd "$(dirname "$0")/.." && pwd)"
WEB="/var/www/villadeciria.com"

if [ "$(id -u)" -eq 0 ]; then
  echo "No ejecutes con sudo. Lánzalo con tu usuario: ./deploy/deploy-ai.sh" >&2
  exit 1
fi

echo "==> Copiando chat_api.py e ingest_knowledge.py"
sudo cp "$REPO/api/chat_api.py" "$WEB/api/chat_api.py"
sudo cp "$REPO/api/ingest_knowledge.py" "$WEB/api/ingest_knowledge.py"
sudo chown www-data:www-data "$WEB/api/chat_api.py" "$WEB/api/ingest_knowledge.py" 2>/dev/null || true

echo "==> Reiniciando chat-api"
sudo systemctl restart chat-api
sleep 2
systemctl is-active chat-api

echo "==> Listo. Prueba: curl -s -X POST http://localhost:8099/ -H 'Content-Type: application/json' -d '{\"pregunta\":\"¿Qué ver en Ciria?\"}'"
