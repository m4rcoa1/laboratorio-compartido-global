#!/usr/bin/env bash
# Ejecuta el prototipo con el entorno virtual (usa el backend Qt de pywebview).
set -e
cd "$(dirname "$0")"

if [ ! -x ".venv/bin/python" ]; then
  echo "No existe el entorno virtual. Creándolo..."
  python3 -m venv --system-site-packages .venv
  .venv/bin/pip install --quiet qtpy
fi

exec .venv/bin/python app.py
