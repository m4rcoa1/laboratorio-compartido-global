"""CP-12: dos confirmaciones simultáneas del mismo horario. Usa una base temporal."""

import tempfile
import threading
from pathlib import Path

from backend import db
from backend.api import Api

with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as carpeta:
    api = Api()
    aprobadas = 0
    for intento in range(20):
        db.DB_PATH = Path(carpeta) / f"prueba{intento}.db"  # no toca la base de la demo
        db.seed_db()
        resp = db.buscar_usuario_por_correo("resp.cl@lab.org")["id"]
        marco = db.buscar_usuario_por_correo("marco@lab.org")["id"]
        equipo = next(e["id"] for e in db.listar_equipos() if e["nombre"] == "Reactor CL-01")
        ids = [db.crear_reserva(equipo, 1, marco, "2027-01-10T10:00:00+00:00", "2027-01-10T12:00:00+00:00")
               for _ in range(2)]

        salida = threading.Barrier(2)
        resultados = []

        def confirmar(reserva_id):
            salida.wait()
            resultados.append(api.confirmar_reserva(reserva_id, resp))

        hilos = [threading.Thread(target=confirmar, args=(i,)) for i in ids]
        for h in hilos:
            h.start()
        for h in hilos:
            h.join()

        estados = sorted(db.get_reserva(i)["estado"] for i in ids)
        aprobadas += estados == ["Confirmada", "Pendiente"] and len(resultados) == 2

    print(f"CP-12: {aprobadas}/20 intentos con una sola reserva confirmada")
    print("APROBADA" if aprobadas == 20 else "FALLIDA")
