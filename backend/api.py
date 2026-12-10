"""Capa de negocio expuesta al frontend (HTML/JS) vía pywebview."""

from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
from zoneinfo import ZoneInfo

from . import db
from .config import C0_MIN, DECIMALES_MOSTRADOS, R_MAX, R_MIN, T_MAX, T_MIN


def ahora_utc_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def a_local(utc_iso: str, zona: str) -> str:
    dt = datetime.fromisoformat(utc_iso)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(ZoneInfo(zona)).strftime("%Y-%m-%d %H:%M %Z")


def parse_utc(value: str) -> datetime:
    s = (value or "").strip()
    if not s:
        raise ValueError("fecha/hora vacía")
    return datetime.strptime(s, "%Y-%m-%dT%H:%M").replace(tzinfo=timezone.utc)


class Api:
    """Interfaz Python <-> JavaScript del prototipo."""

    # ------------------------------ Sesión ---------------------------------

    def login(self, correo: str, clave: str) -> dict:
        usuario = db.buscar_usuario_por_correo(correo)
        if usuario and db.verificar_clave(clave, usuario["password_hash"]):
            return {"ok": True, "usuario": {**usuario, "password_hash": None}}
        return {"ok": False, "error": "Credenciales inválidas."}

    def listar_usuarios(self) -> list[dict]:
        return db.listar_usuarios()

    # ----------------------------- Catálogo --------------------------------

    def get_catalogo(self) -> list[dict]:
        return db.listar_equipos()

    def get_instituciones(self) -> list[dict]:
        return db.listar_instituciones()

    def zonas_horarias(self) -> dict:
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

    def listar_simulaciones(self, usuario_id: int | None = None) -> list[dict]:
        return db.listar_simulaciones(usuario_id=usuario_id)

    def consultar_resultados_proyecto(self, proyecto_id: int, usuario_id: int) -> dict:
        """Valida permisos granulares del proyecto antes de devolver resultados (CP-21 a CP-26)."""
        proyecto = db.get_proyecto(proyecto_id)
        if proyecto is None:
            return {"ok": False, "error": "El proyecto no existe."}
        if not db.puede_consultar_resultados(proyecto_id, usuario_id):
            return {
                "ok": False,
                "error": "ERR-001 · Acceso denegado: no estás autorizado por el responsable para consultar los resultados de este proyecto.",
            }
        sims = db.listar_simulaciones(usuario_id=usuario_id, proyecto_id=proyecto_id)
        return {"ok": True, "proyecto": proyecto["nombre"], "simulaciones": sims}

    def casos_referencia(self) -> list[dict]:
        from .config import CASOS_REFERENCIA

        out = []
        for c in CASOS_REFERENCIA:
            res = self.simular(c["c0"], c["r"], c["t"])
            out.append({**c, "calculado": res.get("resultado")})
        return out

    # ------------------------------ Proyectos ------------------------------

    def listar_proyectos(self) -> list[dict]:
        return db.listar_proyectos()

    def crear_proyecto(self, data: dict) -> dict:
        """Crea un nuevo proyecto Activo con responsable y participantes (CP-02, CP-03)."""
        nombre = (data.get("nombre") or "").strip()
        descripcion = (data.get("descripcion") or "").strip()
        objetivo = (data.get("objetivo") or "").strip()
        if not nombre:
            return {"ok": False, "error": "El nombre del proyecto es obligatorio."}
        try:
            creador_id = int(data["creador_id"])
            institucion_id = int(data["institucion_id"])
            responsable_id = int(data.get("responsable_id") or creador_id)
            participantes_ids = [int(x) for x in (data.get("participantes_ids") or [])]
        except (KeyError, TypeError, ValueError):
            return {"ok": False, "error": "Datos de proyecto incompletos o inválidos."}

        creador = db.get_usuario(creador_id)
        if creador is None or creador["rol"] == "cliente":
            return {"ok": False, "error": "Tu rol no puede crear proyectos."}

        proy_id = db.crear_proyecto(
            nombre, descripcion, objetivo, institucion_id, responsable_id, participantes_ids
        )
        return {"ok": True, "proyecto_id": proy_id}

    def listar_participantes_proyecto(self, proyecto_id: int) -> list[dict]:
        return db.listar_participantes_proyecto(proyecto_id)

    def actualizar_permiso_resultados(
        self, proyecto_id: int, actor_id: int, usuario_id: int, puede_resultados: bool
    ) -> dict:
        """Solo el responsable del proyecto (o docente) autoriza/revoca acceso a resultados."""
        proyecto = db.get_proyecto(proyecto_id)
        if proyecto is None:
            return {"ok": False, "error": "El proyecto no existe."}
        actor = db.get_usuario(actor_id)
        if proyecto["responsable_id"] != actor_id and (actor is None or actor["rol"] != "docente"):
            return {"ok": False, "error": "Solo el responsable del proyecto puede gestionar permisos."}
        if usuario_id == proyecto["responsable_id"] and not puede_resultados:
            return {"ok": False, "error": "No puedes quitar acceso al responsable del proyecto."}
        db.guardar_participante_permiso(proyecto_id, usuario_id, 1 if puede_resultados else 0)
        return {"ok": True}

    def quitar_participante(self, proyecto_id: int, actor_id: int, usuario_id: int) -> dict:
        proyecto = db.get_proyecto(proyecto_id)
        if proyecto is None:
            return {"ok": False, "error": "El proyecto no existe."}
        if proyecto["responsable_id"] != actor_id:
            return {"ok": False, "error": "Solo el responsable del proyecto puede quitar participantes."}
        if usuario_id == proyecto["responsable_id"]:
            return {"ok": False, "error": "No se puede quitar al responsable del proyecto."}
        db.quitar_participante_proyecto(proyecto_id, usuario_id)
        return {"ok": True}

    def cerrar_proyecto(self, proyecto_id: int, usuario_id: int) -> dict:
        usuario = db.get_usuario(usuario_id)
        proyecto = db.get_proyecto(proyecto_id)
        if proyecto is None:
            return {"ok": False, "error": "El proyecto no existe."}
        es_resp_proy = proyecto["responsable_id"] == usuario_id
        if usuario is None or (usuario["rol"] not in ("docente", "responsable") and not es_resp_proy):
            return {"ok": False, "error": "Solo un docente o el responsable pueden cerrar el proyecto."}
        if proyecto["estado"] == "Cerrado":
            return {"ok": False, "error": "El proyecto ya está cerrado."}

        vigentes = db.reservas_vigentes_proyecto(proyecto_id, ahora_utc_iso())
        if vigentes:
            return {"ok": False, "error": f"Hay {len(vigentes)} reserva(s) vigentes; resuélvelas antes de cerrar."}

        db.cerrar_proyecto(proyecto_id)
        return {"ok": True}

    # ------------------------ Uso efectivo y reportes ----------------------

    def registrar_uso(self, data: dict) -> dict:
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
        return db.listar_usos()

    def reporte_por_institucion(self) -> list[dict]:
        return db.reporte_uso_por_institucion()
