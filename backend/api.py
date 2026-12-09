"""Capa de negocio expuesta al frontend (HTML/JS) vía pywebview.

Cada método de la clase Api se vuelve llamable desde JavaScript como
`await window.pywebview.api.<metodo>(...)`.

ESTADO: CASCARÓN.
  - La base de datos, el seed, las lecturas básicas (catálogo, proyectos,
    reservas, reporte) y el motor de simulación YA funcionan.
  - Las operaciones que aplican las reglas de negocio de la minuta quedan
    como stubs: el docstring contiene la especificación exacta y el cuerpo
    un TODO para implementarlas.
"""

from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
from zoneinfo import ZoneInfo

from . import db
from .config import C0_MIN, DECIMALES_MOSTRADOS, R_MAX, R_MIN, T_MAX, T_MIN


# ---------------------------------------------------------------------------
# Utilidades de tiempo / zona horaria
# ---------------------------------------------------------------------------

def ahora_utc_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def a_local(utc_iso: str, zona: str) -> str:
    """Convierte una fecha/hora UTC (ISO) a la zona horaria indicada.

    Regla de la minuta: guardar en UTC y mostrar en la zona de la sede del equipo.
    """
    dt = datetime.fromisoformat(utc_iso)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(ZoneInfo(zona)).strftime("%Y-%m-%d %H:%M %Z")


def parse_utc(value: str) -> datetime:
    """Convierte el valor del input datetime-local ("YYYY-MM-DDTHH:MM") a un
    datetime aware en UTC (los horarios se capturan/guardan en UTC)."""
    s = (value or "").strip()
    if not s:
        raise ValueError("fecha/hora vacía")
    return datetime.strptime(s, "%Y-%m-%dT%H:%M").replace(tzinfo=timezone.utc)


# ---------------------------------------------------------------------------
# API
# ---------------------------------------------------------------------------

class Api:
    """Interfaz Python <-> JavaScript del prototipo."""

    # ------------------------------ Sesión ---------------------------------

    def login(self, correo: str, clave: str) -> dict:
        """Inicio de sesión simple (didáctico). Devuelve los datos del usuario."""
        usuario = db.buscar_usuario_por_correo(correo)
        if usuario and db.verificar_clave(clave, usuario["password_hash"]):
            return {"ok": True, "usuario": {**usuario, "password_hash": None}}
        return {"ok": False, "error": "Credenciales inválidas."}

    # ----------------------------- Catálogo --------------------------------

    def get_catalogo(self) -> list[dict]:
        """Catálogo de los 6 equipos con institución y responsable. (FUNCIONA)"""
        return db.listar_equipos()

    def get_instituciones(self) -> list[dict]:
        return db.listar_instituciones()

    def zonas_horarias(self) -> dict:
        """Mapa país -> zona horaria, para la UI."""
        return {i["pais"]: i["zona_horaria"] for i in db.listar_instituciones()}

    # --------------------------- Reservaciones -----------------------------

    def listar_reservas(self) -> list[dict]:
        reservas = db.listar_reservas()
        sedes = db.listar_instituciones()
        for r in reservas:
            for campo in ("inicio", "fin"):
                utc = datetime.fromisoformat(r[f"{campo}_utc"])
                r[f"{campo}_sedes"] = [
                    f"{s['pais']}: {utc.astimezone(ZoneInfo(s['zona_horaria'])):%d/%m %H:%M}" for s in sedes
                ]
            r["inicio_local"] = a_local(r["inicio_utc"], r["zona_horaria"])
            r["fin_local"] = a_local(r["fin_utc"], r["zona_horaria"])
        return reservas

    def rechazar_reserva(self, reserva_id: int, usuario_id: int, motivo: str) -> dict:
        """Rechaza una reserva Pendiente. Solo el responsable, con motivo obligatorio."""
        reserva = db.get_reserva(reserva_id)
        if reserva is None:
            return {"ok": False, "error": "La reserva no existe."}
        equipo = db.get_equipo(reserva["equipo_id"])
        if equipo["responsable_id"] != usuario_id:
            return {"ok": False, "error": "Solo el responsable del equipo puede rechazar la reserva."}
        if reserva["estado"] != "Pendiente":
            return {"ok": False, "error": "Solo se puede rechazar una reserva Pendiente."}
        motivo = (motivo or "").strip()
        if not motivo:
            return {"ok": False, "error": "Escribe el motivo del rechazo."}
        db.rechazar_reserva(reserva_id, usuario_id, motivo)
        return {"ok": True}

    def crear_reserva(self, data: dict) -> dict:
        """Crea una solicitud de reserva en estado Pendiente.

        Reglas aplicadas:
        - Horarios se guardan en UTC.
        - Solo un participante autorizado de un proyecto Activo puede solicitar.
        - fin debe ser mayor que inicio.
        - El equipo debe existir y estar disponible.
        """
        try:
            solicitante_id = int(data["solicitante_id"])
            equipo_id = int(data["equipo_id"])
            proyecto_id = int(data["proyecto_id"])
            inicio = parse_utc(data["inicio_utc"])
            fin = parse_utc(data["fin_utc"])
        except (KeyError, TypeError, ValueError) as e:
            return {"ok": False, "error": f"Datos incompletos o inválidos: {e}"}

        if fin <= inicio:
            return {"ok": False, "error": "La fecha/hora de fin debe ser posterior a la de inicio."}

        equipo = db.get_equipo(equipo_id)
        if equipo is None:
            return {"ok": False, "error": "El equipo no existe."}
        if equipo["estado"] != "disponible":
            return {"ok": False, "error": "El equipo no está disponible."}

        proyecto = db.get_proyecto(proyecto_id)
        if proyecto is None:
            return {"ok": False, "error": "El proyecto no existe."}
        if proyecto["estado"] != "Activo":
            return {"ok": False, "error": "El proyecto no está Activo (no se pueden solicitar reservas)."}

        if not db.es_participante_autorizado(proyecto_id, solicitante_id):
            return {"ok": False, "error": "Solo un participante autorizado del proyecto puede solicitar la reserva."}

        reserva_id = db.crear_reserva(
            equipo_id, proyecto_id, solicitante_id,
            inicio.isoformat(timespec="seconds"), fin.isoformat(timespec="seconds"),
        )
        return {"ok": True, "reserva_id": reserva_id}

    def confirmar_reserva(self, reserva_id: int, usuario_id: int) -> dict:
        """Confirma una reserva Pendiente. Solo el responsable del equipo puede
        confirmar. Impide el traslape con otra Confirmada (incluso ante
        confirmaciones simultáneas, vía transacción BEGIN IMMEDIATE)."""
        reserva = db.get_reserva(reserva_id)
        if reserva is None:
            return {"ok": False, "error": "La reserva no existe."}

        equipo = db.get_equipo(reserva["equipo_id"])
        if equipo is None or equipo["responsable_id"] != usuario_id:
            return {"ok": False, "error": "Solo el responsable del equipo puede confirmar la reserva."}

        ok, msg = db.confirmar_reserva(reserva_id, usuario_id)
        if not ok:
            return {"ok": False, "error": msg}
        return {"ok": True}

    def cancelar_reserva(self, reserva_id: int, usuario_id: int) -> dict:
        """Cancela una reserva. Pueden hacerlo el solicitante o el responsable del
        equipo. Una reserva Confirmada solo se puede cancelar antes de comenzar.
        El historial conserva quién y cuándo (cancelada_por / cancelada_en)."""
        reserva = db.get_reserva(reserva_id)
        if reserva is None:
            return {"ok": False, "error": "La reserva no existe."}
        if reserva["estado"] in ("Cancelada", "Rechazada"):
            return {"ok": False, "error": f"La reserva ya está {reserva['estado'].lower()}."}

        equipo = db.get_equipo(reserva["equipo_id"])
        if usuario_id not in (reserva["solicitante_id"], equipo["responsable_id"]):
            return {"ok": False, "error": "Solo el solicitante o el responsable del equipo pueden cancelar."}

        if reserva["estado"] == "Confirmada":
            ahora = datetime.now(timezone.utc)
            inicio = datetime.fromisoformat(reserva["inicio_utc"])
            if ahora >= inicio:
                return {"ok": False, "error": "No se puede cancelar una reserva ya iniciada."}

        db.cancelar_reserva(reserva_id, usuario_id, ahora_utc_iso())
        return {"ok": True}

    # ----------------------------- Simulación ------------------------------

    def simular(self, c0: float, r: float, t: int) -> dict:
        """Cf = C0 × (1 + r/100)^t. (FUNCIONA)

        Validaciones: t en [0, 3650] (días), r en [0, 100] (%), C0 >= 0.
        Si t == 0, resultado = C0. Cálculo con precisión completa; redondeo a
        2 decimales solo para mostrar (campo `resultado`).
        """
        c0 = float(c0)
        r = float(r)
        t = int(t)
        if c0 < C0_MIN:
            return {"ok": False, "error": "C0 debe ser mayor o igual a 0."}
        if not (R_MIN <= r <= R_MAX):
            return {"ok": False, "error": f"r debe estar entre {R_MIN:g} % y {R_MAX:g} %."}
        if not (T_MIN <= t <= T_MAX):
            return {"ok": False, "error": f"t debe estar entre {T_MIN} y {T_MAX} días."}

        exacto = c0 * (1 + r / 100.0) ** t
        redondeado = float(
            Decimal(str(exacto)).quantize(
                Decimal("1." + "0" * DECIMALES_MOSTRADOS), rounding=ROUND_HALF_UP
            )
        )
        return {
            "ok": True,
            "c0": c0,
            "r": r,
            "t": t,
            "resultado_exacto": exacto,
            "resultado": redondeado,
            "formula": "Cf = C0 × (1 + r/100)^t",
        }

    def ejecutar_simulacion(self, data: dict) -> dict:
        """Calcula y guarda la ejecución ligada a proyecto, reserva y usuario."""
        try:
            usuario_id = int(data["usuario_id"])
            reserva_id = int(data["reserva_id"])
            c0, r, t = float(data["c0"]), float(data["r"]), int(data["t"])
        except (KeyError, TypeError, ValueError):
            return {"ok": False, "error": "Selecciona una reserva Confirmada y llena C0, r y t."}
        reserva = db.get_reserva(reserva_id)
        if reserva is None or reserva["estado"] != "Confirmada":
            return {"ok": False, "error": "La simulación requiere una reserva Confirmada."}
        proyecto = db.get_proyecto(reserva["proyecto_id"])
        if proyecto["estado"] != "Activo":
            return {"ok": False, "error": "El proyecto no está Activo."}
        if not db.es_participante_autorizado(proyecto["id"], usuario_id):
            return {"ok": False, "error": "Solo un participante autorizado del proyecto puede simular."}
        res = self.simular(c0, r, t)
        if res["ok"]:
            db.guardar_simulacion(proyecto["id"], reserva_id, usuario_id, c0, r, t, res["resultado"])
        return res

    def listar_simulaciones(self) -> list[dict]:
        return db.listar_simulaciones()

    def casos_referencia(self) -> list[dict]:
        """Casos de validación oficiales del motor (minuta)."""
        from .config import CASOS_REFERENCIA

        out = []
        for c in CASOS_REFERENCIA:
            res = self.simular(c["c0"], c["r"], c["t"])
            out.append({**c, "calculado": res.get("resultado")})
        return out

    # ------------------------------ Proyectos ------------------------------

    def listar_proyectos(self) -> list[dict]:
        return db.listar_proyectos()

    def cerrar_proyecto(self, proyecto_id: int, usuario_id: int) -> dict:
        """Cierra un proyecto (solo lectura). Antes de cerrar, exige que no queden
        reservas Pendientes/Confirmadas vigentes. Solo docente o responsable."""
        usuario = db.get_usuario(usuario_id)
        if usuario is None or usuario["rol"] not in ("docente", "responsable"):
            return {"ok": False, "error": "Solo un docente o un responsable puede cerrar el proyecto."}

        proyecto = db.get_proyecto(proyecto_id)
        if proyecto is None:
            return {"ok": False, "error": "El proyecto no existe."}
        if proyecto["estado"] == "Cerrado":
            return {"ok": False, "error": "El proyecto ya está cerrado."}

        vigentes = db.reservas_vigentes_proyecto(proyecto_id, ahora_utc_iso())
        if vigentes:
            return {"ok": False, "error": f"Hay {len(vigentes)} reserva(s) vigentes; resuélvelas antes de cerrar."}

        db.cerrar_proyecto(proyecto_id)
        return {"ok": True}

    # ------------------------ Uso efectivo y reportes ----------------------

    def registrar_uso(self, data: dict) -> dict:
        """Registra el uso efectivo de un equipo. Solo el RESPONSABLE del equipo
        puede hacerlo, con la hora real de inicio y fin. Una reserva Confirmada
        por sí sola NO cuenta como uso."""
        try:
            registrado_por = int(data["registrado_por"])
            reserva_id = int(data["reserva_id"])
            inicio = parse_utc(data["inicio"])
            fin = parse_utc(data["fin"])
        except (KeyError, TypeError, ValueError) as e:
            return {"ok": False, "error": f"Datos incompletos o inválidos: {e}"}

        if fin <= inicio:
            return {"ok": False, "error": "La hora de fin debe ser posterior a la de inicio."}

        ahora = datetime.now(timezone.utc)
        if fin > ahora:
            return {"ok": False, "error": "No se puede registrar uso con fecha futura (horas en UTC)."}

        reserva = db.get_reserva(reserva_id)
        if reserva is None or reserva["estado"] != "Confirmada":
            return {"ok": False, "error": "El uso debe vincularse a una reserva Confirmada."}
        if datetime.fromisoformat(reserva["inicio_utc"]) > ahora:
            return {"ok": False, "error": "La reserva todavía no comienza."}
        if db.reserva_tiene_uso(reserva_id):
            return {"ok": False, "error": "Esa reserva ya tiene un uso registrado."}

        equipo_id = reserva["equipo_id"]
        equipo = db.get_equipo(equipo_id)
        if equipo["responsable_id"] != registrado_por:
            return {"ok": False, "error": "Solo el responsable del equipo puede registrar el uso."}

        horas = round((fin - inicio).total_seconds() / 3600.0, 2)
        uso_id = db.registrar_uso(
            equipo_id, reserva_id, registrado_por,
            inicio.isoformat(timespec="seconds"), fin.isoformat(timespec="seconds"), horas,
        )
        return {"ok": True, "uso_id": uso_id, "horas": horas}

    def listar_usos(self) -> list[dict]:
        """Usos efectivos registrados. (FUNCIONA)"""
        return db.listar_usos()

    def reporte_por_institucion(self) -> list[dict]:
        """Número de usos y horas totales, atribuidos a la institución DUEÑA del
        equipo. (FUNCIONA sobre los datos seed)"""
        return db.reporte_uso_por_institucion()
