"""Punto de entrada de la aplicación de escritorio.

Ventana nativa (pywebview) que carga la interfaz HTML y expone el backend
Python a JavaScript vía `window.pywebview.api`.

Ejecutar con:  python app.py
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

import webview

from backend.api import Api
from backend.config import UI_DIR
from backend.db import init_db, seed_db


def main() -> None:
    # Prepara la base de datos (crea tablas y siembra datos de ejemplo).
    init_db()
    seed_db()

    api = Api()

    index_html = UI_DIR / "index.html"
    if not index_html.exists():
        sys.exit(f"No se encontró la interfaz en {index_html}")

    # debug=True abre las herramientas de desarrollo; útil para depurar.
    debug = os.environ.get("PROTOTIPO_DEBUG", "1") == "1"

    webview.create_window(
        title="Laboratorio Compartido Global",
        url=str(index_html),
        js_api=api,
        width=1280,
        height=820,
        min_size=(480, 400),
    )

    webview.start(debug=debug)


if __name__ == "__main__":
    main()
