"""Constantes y configuración del prototipo.

Valores tomados de la minuta confirmada con el cliente (Héctor Molina):

Modelo de simulación:  Cf = C0 × (1 + r/100)^t
  - t : pasos, cada paso = 1 día entero, entre 0 y 3650.
  - r : tasa en porcentaje, entre 0 % y 100 %.
  - C0: cantidad inicial, mayor o igual a 0, etiqueta genérica "unidades".
  - Si t == 0, el resultado es C0.
  - Cálculo con precisión completa; redondeo a 2 decimales solo al mostrar.
"""

from pathlib import Path

# -- Rutas ---------------------------------------------------------------
BASE_DIR = Path(__file__).resolve().parent.parent          # carpeta "prototipo"
UI_DIR = BASE_DIR / "ui"
DATA_DIR = BASE_DIR / "data"
DB_PATH = DATA_DIR / "laboratorio.db"

# -- Simulación ----------------------------------------------------------
T_MIN = 0
T_MAX = 3650
R_MIN = 0.0
R_MAX = 100.0
C0_MIN = 0.0
DECIMALES_MOSTRADOS = 2

# Casos de referencia oficiales de validación del motor (minuta).
CASOS_REFERENCIA = [
    {"c0": 100.0, "r": 10.0, "t": 2, "esperado": 121.00},
    {"c0": 50.0, "r": 20.0, "t": 2, "esperado": 72.00},
    {"c0": 200.0, "r": 50.0, "t": 3, "esperado": 675.00},
]

# -- Estados -------------------------------------------------------------
ESTADOS_RESERVA = ["Pendiente", "Confirmada", "Cancelada", "Rechazada"]
ESTADOS_PROYECTO = ["Activo", "Cerrado"]
ESTADOS_EQUIPO = ["disponible", "en_mantenimiento"]
ROLES = ["investigador", "responsable", "docente", "cliente"]

# -- Datos semilla (demo) ------------------------------------------------
INSTITUCIONES = [
    {"nombre": "Instituto de Biotecnología UTM", "pais": "México", "zona_horaria": "America/Mexico_City"},
    {"nombre": "Centro de Física Aplicada", "pais": "Chile", "zona_horaria": "America/Santiago"},
    {"nombre": "Instituto de Ciencias del Mar", "pais": "España", "zona_horaria": "Europe/Madrid"},
]

EQUIPOS = [
    {"nombre": "Espectrómetro MX-01", "descripcion": "Análisis espectral UV-Vis", "pais": "México"},
    {"nombre": "Microscopio MX-02", "descripcion": "Microscopía de fluorescencia", "pais": "México"},
    {"nombre": "Reactor CL-01", "descripcion": "Reactor de síntesis a presión", "pais": "Chile"},
    {"nombre": "Cromatógrafo CL-02", "descripcion": "Cromatografía líquida HPLC", "pais": "Chile"},
    {"nombre": "Secuenciador ES-01", "descripcion": "Secuenciación de nueva generación", "pais": "España"},
    {"nombre": "Centrífuga ES-02", "descripcion": "Ultracentrífuga refrigerada", "pais": "España"},
]

# Usuario demo: correo, clave (plana, se hashea al sembrar), rol, país, nombre.
USUARIOS_DEMO = [
    {"nombre": "Vanesa Garcia Procopio", "correo": "vanesa@lab.org", "clave": "demo123", "rol": "responsable", "pais": "México"},
    {"nombre": "Marco Antonio Vásquez Cruz", "correo": "marco@lab.org", "clave": "demo123", "rol": "investigador", "pais": "México"},
    {"nombre": "Luis Angel Reyes Cruz", "correo": "luis@lab.org", "clave": "demo123", "rol": "investigador", "pais": "México"},
    {"nombre": "Alejandra Martinez Martinez", "correo": "alejandra@lab.org", "clave": "demo123", "rol": "investigador", "pais": "México"},
    {"nombre": "Responsable Chile", "correo": "resp.cl@lab.org", "clave": "demo123", "rol": "responsable", "pais": "Chile"},
    {"nombre": "Responsable España", "correo": "resp.es@lab.org", "clave": "demo123", "rol": "responsable", "pais": "España"},
    {"nombre": "Héctor Molina", "correo": "hector@lab.org", "clave": "demo123", "rol": "cliente", "pais": "México"},
    {"nombre": "Mario Moreno Rocha", "correo": "mario@lab.org", "clave": "demo123", "rol": "docente", "pais": "México"},
]

PROYECTO_DEMO = {
    "nombre": "Genómica comparada (demo)",
    "descripcion": "Proyecto de ejemplo para validar el flujo completo de la primera demostración.",
}
