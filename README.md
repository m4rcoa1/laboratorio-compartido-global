# Laboratorio Compartido Global — Prototipo (cascarón)

Aplicación de **escritorio** (Python + HTML) para el prototipo funcional del
equipo IV (502-B). Usa **pywebview** para la ventana nativa y **SQLite** como
base de datos.

> Estado: **prototipo funcional**. Base de datos, seed, lecturas, motor de
> simulación y las **reglas de negocio** (reservas, confirmación, cancelación,
> cierre de proyecto y registro de uso) ya están implementadas. Interfaz con
> dashboard, modales y **modo claro/oscuro**.

## Requisitos

- Python 3.9 o superior.

## Instalación y ejecución

Windows (PowerShell), dentro de la carpeta del proyecto:

```powershell
py -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python preparar_demo.py
.venv\Scripts\python app.py
```

Linux:

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt PyQt6 PyQt6-WebEngine qtpy
.venv/bin/python preparar_demo.py
.venv/bin/python app.py
```

`preparar_demo.py` borra la base local y crea `data/laboratorio.db` con los datos
semilla. Ejecútalo al actualizar desde una versión anterior.

## Usuarios demo (contraseña: `demo123`)

En la pantalla de login podés hacer **clic** sobre cualquiera para entrar directo.

| Correo            | Rol                    |
|-------------------|------------------------|
| `vanesa@lab.org`  | Responsable · México   |
| `marco@lab.org`   | Investigador · México  |
| `luis@lab.org`    | Investigador · México  |
| `alejandra@lab.org` | Investigador · México|
| `resp.cl@lab.org` | Responsable · Chile    |
| `resp.es@lab.org` | Responsable · España   |
| `hector@lab.org`  | Cliente · consorcio    |
| `mario@lab.org`   | Docente                |

## Roles y permisos

Cada rol ve solo las pantallas y botones que puede usar (y el backend vuelve a
validar cada operación):

| Rol          | Pantallas visibles | Acciones permitidas |
|--------------|--------------------|---------------------|
| **cliente**  | Inicio, Catálogo, Reportes | Ninguna (solo lectura) |
| **investigador** | Inicio, Catálogo, Reservas, Simulación, Proyectos | Crear reserva, cancelar la propia |
| **responsable** | Todas | Crear reserva, confirmar, cancelar, registrar uso |
| **docente**  | Todas | Cerrar proyectos |

Notas:

- Confirmar y registrar uso requieren ser **responsable del equipo** en cuestión
  (la UI solo muestra el botón si te corresponde).
- Cerrar un proyecto lo hace el **docente**, y solo si no
  quedan reservas vigentes.
- El `investigador` solo ve "Cancelar" en sus propias reservas; el `responsable`
  en las de sus equipos.

## Estructura del proyecto

```
prototipo/
├── app.py                 # Punto de entrada: crea la ventana pywebview
├── requirements.txt
├── README.md
├── backend/
│   ├── __init__.py
│   ├── config.py          # Constantes, estados y datos semilla
│   ├── db.py              # Conexión SQLite, esquema, seed y escrituras
│   └── api.py             # Clase Api (puente Python <-> JS) y reglas de negocio
├── ui/
│   ├── index.html         # Interfaz (sidebar + vistas + modales)
│   ├── css/style.css      # Tema claro y oscuro (data-theme)
│   └── js/app.js
└── data/                  # Se crea al ejecutar (laboratorio.db)
```

## Qué funciona

- Login contra la base de datos (con roles: investigador, responsable, docente, cliente).
- Dashboard con métricas (equipos disponibles, reservas activas, proyectos, horas de uso).
- Catálogo de los **6 equipos** (2 por institución) con responsable y zona horaria.
- **Reservaciones**: crear (Pendiente), confirmar, rechazar con motivo, cancelar (hora UTC y de las tres sedes); solo las Confirmadas
  bloquean el horario, los horarios contiguos se permiten y los traslapes se rechazan
  (con transacción `BEGIN IMMEDIATE` para evitar la condición de carrera).
- Motor de simulación `Cf = C0 × (1 + r/100)^t` con validaciones y redondeo a
  2 decimales, incluidos los **3 casos de referencia** de la minuta.
- **Simulaciones**: cada ejecución se guarda ligada a proyecto, reserva y usuario.
- **Proyectos**: ciclo Activo → Cerrado (exige resolver reservas vigentes antes de cerrar).
- **Uso efectivo**: solo el responsable del equipo registra, sobre una reserva Confirmada y sin fechas futuras.
- Reporte de uso por institución dueña (tabla + gráfico de barras).
- **Modo claro/oscuro** con switch en la barra superior (la preferencia se guarda).

## Reglas de negocio implementadas (`backend/api.py` + `backend/db.py`)

| Operación           | Regla de la minuta aplicada |
|---------------------|-----------------------------|
| `crear_reserva`     | Guarda en UTC; solo participantes autorizados de proyecto Activo; fin > inicio; equipo disponible. |
| `confirmar_reserva` | Solo el responsable confirma; rechaza traslape con otra Confirmada; transacción para confirmaciones simultáneas. |
| `cancelar_reserva`  | Solicitante o responsable; una Confirmada no se cancela si ya comenzó; registra quién/cuándo. |
| `cerrar_proyecto`   | Exige resolver reservas Pendientes/Confirmadas vigentes; luego pasa a Cerrado (solo lectura). |
| `registrar_uso`     | Solo el responsable registra, con hora real de inicio/fin; calcula las horas automáticamente. |

Los errores de validación se muestran como mensajes claros en la interfaz (por
ejemplo, "Solo el responsable del equipo puede confirmar la reserva").

## Fuera del alcance del flujo principal

- Alta de proyectos (CP-02, CP-03).
- Permisos granulares sobre resultados (CP-21 a CP-26).

## Notas

- El hash de contraseñas es `sha256` simple, **solo didáctico** (no usar en producción).
- El HTML puede previsualizarse en un navegador abriendo `ui/index.html`
  (usa un mock automático cuando no hay pywebview).
