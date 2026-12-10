"""Capa de datos: conexión SQLite, esquema y datos semilla."""

from __future__ import annotations

import hashlib
import sqlite3
from datetime import datetime, timedelta, timezone

from .config import (
    DB_PATH,
    EQUIPOS,
    INSTITUCIONES,
    PROYECTO_DEMO,
    USUARIOS_DEMO,
)

SCHEMA = """
CREATE TABLE IF NOT EXISTS instituciones (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre        TEXT NOT NULL UNIQUE,
    pais          TEXT NOT NULL,
    zona_horaria  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS usuarios (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre         TEXT NOT NULL,
    correo         TEXT NOT NULL UNIQUE,
    password_hash  TEXT NOT NULL,
    rol            TEXT NOT NULL CHECK (rol IN ('investigador','responsable','docente','cliente')),
    institucion_id INTEGER REFERENCES instituciones(id),
    activo         INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS equipos (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre         TEXT NOT NULL,
    descripcion    TEXT,
    institucion_id INTEGER NOT NULL REFERENCES instituciones(id),
    responsable_id INTEGER REFERENCES usuarios(id),
    estado         TEXT NOT NULL DEFAULT 'disponible'
                   CHECK (estado IN ('disponible','en_mantenimiento'))
);

CREATE TABLE IF NOT EXISTS proyectos (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre         TEXT NOT NULL,
    descripcion    TEXT,
    objetivo       TEXT,
    institucion_id INTEGER REFERENCES instituciones(id),
    responsable_id INTEGER REFERENCES usuarios(id),
    estado         TEXT NOT NULL DEFAULT 'Activo' CHECK (estado IN ('Activo','Cerrado')),
    creado_en      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS proyecto_participantes (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    proyecto_id      INTEGER NOT NULL REFERENCES proyectos(id),
    usuario_id       INTEGER NOT NULL REFERENCES usuarios(id),
    autorizado       INTEGER NOT NULL DEFAULT 1,
    puede_resultados INTEGER NOT NULL DEFAULT 1,
    UNIQUE (proyecto_id, usuario_id)
);

CREATE TABLE IF NOT EXISTS reservas (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    equipo_id      INTEGER NOT NULL REFERENCES equipos(id),
    proyecto_id    INTEGER NOT NULL REFERENCES proyectos(id),
    solicitante_id INTEGER NOT NULL REFERENCES usuarios(id),
    estado         TEXT NOT NULL DEFAULT 'Pendiente'
                   CHECK (estado IN ('Pendiente','Confirmada','Cancelada','Rechazada')),
    inicio_utc     TEXT NOT NULL,
    fin_utc        TEXT NOT NULL,
    confirmada_por INTEGER REFERENCES usuarios(id),
    cancelada_por  INTEGER REFERENCES usuarios(id),
    cancelada_en   TEXT,
    rechazada_por  INTEGER REFERENCES usuarios(id),
    rechazada_en   TEXT,
    motivo_rechazo TEXT,
    creada_en      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS simulaciones (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    proyecto_id   INTEGER NOT NULL REFERENCES proyectos(id),
    reserva_id    INTEGER REFERENCES reservas(id),
    ejecutada_por INTEGER NOT NULL REFERENCES usuarios(id),
    c0            REAL NOT NULL,
    r             REAL NOT NULL,
    t             INTEGER NOT NULL,
    resultado     REAL NOT NULL,
    ejecutada_en  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS usos (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    equipo_id      INTEGER NOT NULL REFERENCES equipos(id),
    reserva_id     INTEGER REFERENCES reservas(id),
    registrado_por INTEGER NOT NULL REFERENCES usuarios(id),
    inicio         TEXT NOT NULL,
    fin            TEXT NOT NULL,
    horas          REAL NOT NULL,
    registrado_en  TEXT NOT NULL
);
"""


def _connect() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def _dict(row: sqlite3.Row | None) -> dict | None:
    return dict(row) if row is not None else None


def _dicts(rows) -> list[dict]:
    return [dict(r) for r in rows]


def _hash(clave: str) -> str:
    return hashlib.sha256(clave.encode("utf-8")).hexdigest()


def _utc(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).isoformat(timespec="seconds")


def init_db() -> None:
    with _connect() as conn:
        conn.executescript(SCHEMA)


def verificar_clave(clave: str, password_hash: str) -> bool:
    return _hash(clave) == password_hash


def seed_db() -> None:
    init_db()
    with _connect() as conn:
        if conn.execute("SELECT COUNT(*) AS n FROM instituciones").fetchone()["n"] > 0:
            return

        ids_inst = {}
        for inst in INSTITUCIONES:
            cur = conn.execute(
                "INSERT INTO instituciones (nombre, pais, zona_horaria) VALUES (?, ?, ?)",
                (inst["nombre"], inst["pais"], inst["zona_horaria"]),
            )
            ids_inst[inst["pais"]] = cur.lastrowid

        ids_user = {}
        for u in USUARIOS_DEMO:
            inst_id = ids_inst.get(u["pais"])
            cur = conn.execute(
                "INSERT INTO usuarios (nombre, correo, password_hash, rol, institucion_id) "
                "VALUES (?, ?, ?, ?, ?)",
                (u["nombre"], u["correo"], _hash(u["clave"]), u["rol"], inst_id),
            )
            ids_user[u["correo"]] = cur.lastrowid

        responsable_por_pais = {
            "México": ids_user["vanesa@lab.org"],
            "Chile": ids_user["resp.cl@lab.org"],
            "España": ids_user["resp.es@lab.org"],
        }

        ids_equipo = {}
        for eq in EQUIPOS:
            cur = conn.execute(
                "INSERT INTO equipos (nombre, descripcion, institucion_id, responsable_id, estado) "
                "VALUES (?, ?, ?, ?, 'disponible')",
                (eq["nombre"], eq["descripcion"], ids_inst[eq["pais"]], responsable_por_pais[eq["pais"]]),
            )
            ids_equipo[eq["nombre"]] = cur.lastrowid

        # Proyecto demo (Activo) con Vanesa como responsable
        cur = conn.execute(
            "INSERT INTO proyectos (nombre, descripcion, objetivo, institucion_id, responsable_id, estado, creado_en) "
            "VALUES (?, ?, ?, ?, ?, 'Activo', ?)",
            (
                PROYECTO_DEMO["nombre"],
                PROYECTO_DEMO["descripcion"],
                "Validar colaboración y simulaciones entre sedes",
                ids_inst["México"],
                ids_user["vanesa@lab.org"],
                _utc(datetime.now(timezone.utc)),
            ),
        )
        id_proyecto = cur.lastrowid

        # Participantes iniciales (Vanesa, Marco y Luis pueden ver resultados; Alejandra y otros no)
        for correo in ("vanesa@lab.org", "marco@lab.org", "luis@lab.org"):
            conn.execute(
                "INSERT INTO proyecto_participantes (proyecto_id, usuario_id, autorizado, puede_resultados) "
                "VALUES (?, ?, 1, 1)",
                (id_proyecto, ids_user[correo]),
            )

        base = datetime(2026, 12, 1, 10, 0, tzinfo=timezone.utc)
        conn.execute(
            "INSERT INTO reservas (equipo_id, proyecto_id, solicitante_id, estado, inicio_utc, fin_utc, "
            "confirmada_por, creada_en) VALUES (?, ?, ?, 'Confirmada', ?, ?, ?, ?)",
            (
                ids_equipo["Espectrómetro MX-01"], id_proyecto, ids_user["marco@lab.org"],
                _utc(base), _utc(base + timedelta(hours=2)), ids_user["vanesa@lab.org"],
                _utc(base - timedelta(days=1)),
            ),
        )
        id_reserva_confirmada = conn.execute("SELECT last_insert_rowid() AS i").fetchone()["i"]

        conn.execute(
            "INSERT INTO reservas (equipo_id, proyecto_id, solicitante_id, estado, inicio_utc, fin_utc, creada_en) "
            "VALUES (?, ?, ?, 'Pendiente', ?, ?, ?)",
            (
                ids_equipo["Reactor CL-01"], id_proyecto, ids_user["vanesa@lab.org"],
                _utc(base + timedelta(hours=4)), _utc(base + timedelta(hours=6)),
                _utc(base - timedelta(days=1)),
            ),
        )

        conn.execute(
            "INSERT INTO simulaciones (proyecto_id, reserva_id, ejecutada_por, c0, r, t, resultado, ejecutada_en) "
            "VALUES (?, ?, ?, 100, 10, 2, 121, ?)",
            (id_proyecto, id_reserva_confirmada, ids_user["marco@lab.org"], _utc(base + timedelta(minutes=30))),
        )

        conn.execute(
            "INSERT INTO usos (equipo_id, reserva_id, registrado_por, inicio, fin, horas, registrado_en) "
            "VALUES (?, ?, ?, ?, ?, 2.0, ?)",
            (
                ids_equipo["Espectrómetro MX-01"], id_reserva_confirmada,
                ids_user["vanesa@lab.org"], _utc(base), _utc(base + timedelta(hours=2)),
                _utc(base + timedelta(hours=2, minutes=5)),
            ),
        )


# ---------------------------------------------------------------------------
# Lecturas
# ---------------------------------------------------------------------------

def buscar_usuario_por_correo(correo: str) -> dict | None:
    with _connect() as conn:
        row = conn.execute("SELECT * FROM usuarios WHERE correo = ?", (correo,)).fetchone()
    return _dict(row)


def listar_usuarios() -> list[dict]:
    with _connect() as conn:
        rows = conn.execute(
            "SELECT u.id, u.nombre, u.correo, u.rol, i.pais "
            "FROM usuarios u LEFT JOIN instituciones i ON i.id = u.institucion_id "
            "WHERE u.activo = 1 ORDER BY u.id"
        ).fetchall()
    return _dicts(rows)


def listar_instituciones() -> list[dict]:
    with _connect() as conn:
        rows = conn.execute(
            "SELECT i.*, (SELECT COUNT(*) FROM equipos e WHERE e.institucion_id = i.id) AS equipos "
            "FROM instituciones i ORDER BY i.pais"
        ).fetchall()
    return _dicts(rows)


def listar_equipos() -> list[dict]:
    with _connect() as conn:
        rows = conn.execute(
            "SELECT e.id, e.nombre, e.descripcion, e.estado, "
            "       i.nombre AS institucion, i.pais, i.zona_horaria, "
            "       u.nombre AS responsable "
            "FROM equipos e "
            "JOIN instituciones i ON i.id = e.institucion_id "
            "LEFT JOIN usuarios u ON u.id = e.responsable_id "
            "ORDER BY e.id"
        ).fetchall()
    return _dicts(rows)


def listar_proyectos() -> list[dict]:
    with _connect() as conn:
        rows = conn.execute(
            "SELECT p.*, u.nombre AS responsable_nombre, i.nombre AS institucion_nombre, "
            "       (SELECT COUNT(*) FROM proyecto_participantes pp WHERE pp.proyecto_id = p.id) AS participantes "
            "FROM proyectos p "
            "LEFT JOIN usuarios u ON u.id = p.responsable_id "
            "LEFT JOIN instituciones i ON i.id = p.institucion_id "
            "ORDER BY p.id"
        ).fetchall()
    return _dicts(rows)


def listar_participantes_proyecto(proyecto_id: int) -> list[dict]:
    with _connect() as conn:
        rows = conn.execute(
            "SELECT pp.id, pp.proyecto_id, pp.usuario_id, pp.autorizado, pp.puede_resultados, "
            "       u.nombre, u.correo, u.rol "
            "FROM proyecto_participantes pp "
            "JOIN usuarios u ON u.id = pp.usuario_id "
            "WHERE pp.proyecto_id = ? ORDER BY u.id",
            (proyecto_id,),
        ).fetchall()
    return _dicts(rows)


def listar_reservas() -> list[dict]:
    with _connect() as conn:
        rows = conn.execute(
            "SELECT r.*, e.nombre AS equipo, e.responsable_id AS equipo_responsable_id, "
            "       p.nombre AS proyecto, u.nombre AS solicitante, i.zona_horaria "
            "FROM reservas r "
            "JOIN equipos e ON e.id = r.equipo_id "
            "JOIN instituciones i ON i.id = e.institucion_id "
            "JOIN proyectos p ON p.id = r.proyecto_id "
            "JOIN usuarios u ON u.id = r.solicitante_id "
            "ORDER BY r.inicio_utc"
        ).fetchall()
    return _dicts(rows)


def listar_usos() -> list[dict]:
    with _connect() as conn:
        rows = conn.execute(
            "SELECT u.*, e.nombre AS equipo, i.nombre AS institucion, us.nombre AS registrador "
            "FROM usos u "
            "JOIN equipos e ON e.id = u.equipo_id "
            "JOIN instituciones i ON i.id = e.institucion_id "
            "JOIN usuarios us ON us.id = u.registrado_por "
            "ORDER BY u.registrado_en DESC"
        ).fetchall()
    return _dicts(rows)


def reporte_uso_por_institucion() -> list[dict]:
    with _connect() as conn:
        rows = conn.execute(
            "SELECT i.id, i.nombre, i.pais, "
            "       COUNT(u.id) AS usos, "
            "       COALESCE(SUM(u.horas), 0) AS horas_totales "
            "FROM instituciones i "
            "JOIN equipos e ON e.institucion_id = i.id "
            "LEFT JOIN usos u ON u.equipo_id = e.id "
            "GROUP BY i.id "
            "ORDER BY i.pais"
        ).fetchall()
    return _dicts(rows)


# ---------------------------------------------------------------------------
# Lecturas auxiliares y permisos
# ---------------------------------------------------------------------------

def get_usuario(usuario_id: int) -> dict | None:
    with _connect() as conn:
        return _dict(conn.execute("SELECT * FROM usuarios WHERE id = ?", (usuario_id,)).fetchone())


def get_equipo(equipo_id: int) -> dict | None:
    with _connect() as conn:
        return _dict(conn.execute("SELECT * FROM equipos WHERE id = ?", (equipo_id,)).fetchone())


def get_proyecto(proyecto_id: int) -> dict | None:
    with _connect() as conn:
        return _dict(conn.execute("SELECT * FROM proyectos WHERE id = ?", (proyecto_id,)).fetchone())


def get_reserva(reserva_id: int) -> dict | None:
    with _connect() as conn:
        return _dict(conn.execute("SELECT * FROM reservas WHERE id = ?", (reserva_id,)).fetchone())


def es_participante_autorizado(proyecto_id: int, usuario_id: int) -> bool:
    with _connect() as conn:
        proy = conn.execute("SELECT responsable_id FROM proyectos WHERE id = ?", (proyecto_id,)).fetchone()
        if proy and proy["responsable_id"] == usuario_id:
            return True
        row = conn.execute(
            "SELECT 1 FROM proyecto_participantes WHERE proyecto_id = ? AND usuario_id = ? AND autorizado = 1",
            (proyecto_id, usuario_id),
        ).fetchone()
    return row is not None


def puede_consultar_resultados(proyecto_id: int, usuario_id: int) -> bool:
    with _connect() as conn:
        proy = conn.execute("SELECT responsable_id FROM proyectos WHERE id = ?", (proyecto_id,)).fetchone()
        if proy and proy["responsable_id"] == usuario_id:
            return True
        row = conn.execute(
            "SELECT 1 FROM proyecto_participantes "
            "WHERE proyecto_id = ? AND usuario_id = ? AND autorizado = 1 AND puede_resultados = 1",
            (proyecto_id, usuario_id),
        ).fetchone()
    return row is not None


def reservas_vigentes_proyecto(proyecto_id: int, ahora_utc: str) -> list[dict]:
    with _connect() as conn:
        rows = conn.execute(
            "SELECT * FROM reservas WHERE proyecto_id = ? AND estado IN ('Pendiente','Confirmada') AND fin_utc > ?",
            (proyecto_id, ahora_utc),
        ).fetchall()
    return _dicts(rows)


# ---------------------------------------------------------------------------
# Escrituras
# ---------------------------------------------------------------------------

def crear_proyecto(
    nombre: str,
    descripcion: str,
    objetivo: str,
    institucion_id: int,
    responsable_id: int,
    participantes_ids: list[int],
) -> int:
    with _connect() as conn:
        cur = conn.execute(
            "INSERT INTO proyectos (nombre, descripcion, objetivo, institucion_id, responsable_id, estado, creado_en) "
            "VALUES (?, ?, ?, ?, ?, 'Activo', ?)",
            (nombre, descripcion, objetivo, institucion_id, responsable_id, _utc(datetime.now(timezone.utc))),
        )
        proy_id = cur.lastrowid
        todos = set(participantes_ids)
        todos.add(responsable_id)
        for uid in todos:
            conn.execute(
                "INSERT OR IGNORE INTO proyecto_participantes (proyecto_id, usuario_id, autorizado, puede_resultados) "
                "VALUES (?, ?, 1, 1)",
                (proy_id, uid),
            )
        return proy_id


def guardar_participante_permiso(proyecto_id: int, usuario_id: int, puede_resultados: int) -> None:
    with _connect() as conn:
        conn.execute(
            "INSERT INTO proyecto_participantes (proyecto_id, usuario_id, autorizado, puede_resultados) "
            "VALUES (?, ?, 1, ?) "
            "ON CONFLICT(proyecto_id, usuario_id) DO UPDATE SET autorizado = 1, puede_resultados = excluded.puede_resultados",
            (proyecto_id, usuario_id, 1 if puede_resultados else 0),
        )


def quitar_participante_proyecto(proyecto_id: int, usuario_id: int) -> None:
    with _connect() as conn:
        conn.execute(
            "DELETE FROM proyecto_participantes WHERE proyecto_id = ? AND usuario_id = ?",
            (proyecto_id, usuario_id),
        )


def crear_reserva(equipo_id: int, proyecto_id: int, solicitante_id: int, inicio_utc: str, fin_utc: str) -> int:
    with _connect() as conn:
        cur = conn.execute(
            "INSERT INTO reservas (equipo_id, proyecto_id, solicitante_id, estado, inicio_utc, fin_utc, creada_en) "
            "VALUES (?, ?, ?, 'Pendiente', ?, ?, ?)",
            (equipo_id, proyecto_id, solicitante_id, inicio_utc, fin_utc, _utc(datetime.now(timezone.utc))),
        )
        return cur.lastrowid


def confirmar_reserva(reserva_id: int, confirmado_por: int) -> tuple[bool, str]:
    conn = _connect()
    try:
        conn.execute("BEGIN IMMEDIATE")
        r = conn.execute("SELECT * FROM reservas WHERE id = ?", (reserva_id,)).fetchone()
        if r is None:
            conn.rollback()
            return False, "La reserva no existe."
        if r["estado"] != "Pendiente":
            conn.rollback()
            return False, f"La reserva ya está en estado {r['estado']}."

        solapa = conn.execute(
            "SELECT id FROM reservas "
            "WHERE equipo_id = ? AND estado = 'Confirmada' AND id <> ? "
            "AND inicio_utc < ? AND fin_utc > ?",
            (r["equipo_id"], reserva_id, r["fin_utc"], r["inicio_utc"]),
        ).fetchone()
        if solapa:
            conn.rollback()
            return False, "El horario se traslapa con otra reserva Confirmada del mismo equipo."

        conn.execute(
            "UPDATE reservas SET estado = 'Confirmada', confirmada_por = ? WHERE id = ?",
            (confirmado_por, reserva_id),
        )
        conn.commit()
        return True, ""
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def cancelar_reserva(reserva_id: int, cancelado_por: int, cancelada_en: str) -> None:
    with _connect() as conn:
        conn.execute(
            "UPDATE reservas SET estado = 'Cancelada', cancelada_por = ?, cancelada_en = ? WHERE id = ?",
            (cancelado_por, cancelada_en, reserva_id),
        )


def cerrar_proyecto(proyecto_id: int) -> None:
    with _connect() as conn:
        conn.execute("UPDATE proyectos SET estado = 'Cerrado' WHERE id = ?", (proyecto_id,))


def registrar_uso(equipo_id: int, reserva_id: int, registrado_por: int, inicio: str, fin: str, horas: float) -> int:
    with _connect() as conn:
        cur = conn.execute(
            "INSERT INTO usos (equipo_id, reserva_id, registrado_por, inicio, fin, horas, registrado_en) "
            "VALUES (?, ?, ?, ?, ?, ?, ?)",
            (equipo_id, reserva_id, registrado_por, inicio, fin, horas, _utc(datetime.now(timezone.utc))),
        )
        return cur.lastrowid


def rechazar_reserva(reserva_id: int, rechazado_por: int, motivo: str) -> None:
    with _connect() as conn:
        conn.execute(
            "UPDATE reservas SET estado = 'Rechazada', rechazada_por = ?, rechazada_en = ?, motivo_rechazo = ? "
            "WHERE id = ?",
            (rechazado_por, _utc(datetime.now(timezone.utc)), motivo, reserva_id),
        )


def guardar_simulacion(proyecto_id, reserva_id, usuario_id, c0, r, t, resultado) -> int:
    with _connect() as conn:
        cur = conn.execute(
            "INSERT INTO simulaciones (proyecto_id, reserva_id, ejecutada_por, c0, r, t, resultado, ejecutada_en) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (proyecto_id, reserva_id, usuario_id, c0, r, t, resultado, _utc(datetime.now(timezone.utc))),
        )
        return cur.lastrowid


def listar_simulaciones(usuario_id: int | None = None, proyecto_id: int | None = None) -> list[dict]:
    with _connect() as conn:
        sql = (
            "SELECT s.*, p.nombre AS proyecto, u.nombre AS usuario, e.nombre AS equipo "
            "FROM simulaciones s "
            "JOIN proyectos p ON p.id = s.proyecto_id "
            "JOIN usuarios u ON u.id = s.ejecutada_por "
            "LEFT JOIN reservas r ON r.id = s.reserva_id "
            "LEFT JOIN equipos e ON e.id = r.equipo_id "
        )
        params = []
        if proyecto_id is not None:
            sql += "WHERE s.proyecto_id = ? "
            params.append(proyecto_id)
        sql += "ORDER BY s.id DESC"
        rows = _dicts(conn.execute(sql, params).fetchall())
    if usuario_id is not None:
        rows = [row for row in rows if puede_consultar_resultados(row["proyecto_id"], usuario_id)]
    return rows


def reserva_tiene_uso(reserva_id: int) -> bool:
    with _connect() as conn:
        return conn.execute("SELECT 1 FROM usos WHERE reserva_id = ?", (reserva_id,)).fetchone() is not None
