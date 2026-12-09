"""Borra la base local y la vuelve a crear con los datos semilla."""

from backend.config import DB_PATH
from backend.db import seed_db

DB_PATH.unlink(missing_ok=True)
seed_db()
print(f"Base de demo lista: {DB_PATH}")
