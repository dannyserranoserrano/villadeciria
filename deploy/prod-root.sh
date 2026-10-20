#!/usr/bin/env bash
# Ejecuta prod.sh como root desde el bot de Telegram (sudoers acotado).
set -euo pipefail
export ALLOW_ROOT=1
exec /usr/bin/bash "$(dirname "$0")/prod.sh"
