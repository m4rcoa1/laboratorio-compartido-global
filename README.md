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
- Un entorno gráfico (X11 o Wayland).
- Backend de pywebview: en este proyecto usamos **Qt** (PyQt6 + PyQt6-WebEngine
  + `qtpy`), que ya viene con el sistema. El backend GTK/WebKit está roto en
  CachyOS (ver *Nota técnica* abajo), por eso no lo usamos.

## Cómo ejecutar

```bash
cd prototipo
./run.sh
```

`run.sh` crea (si hace falta) un entorno virtual con `--system-site-packages`,
instala `qtpy` y lanza la app con el backend Qt. La primera vez crea y siembra
automáticamente la base `data/laboratorio.db`.

Para desactivar las herramientas de desarrollo (devtools):

```bash
PROTOTIPO_DEBUG=0 ./run.sh
```

### Alternativa sin entorno virtual

Si preferís correr con el Python del sistema directamente, instalá el puente
que falta:

```bash
sudo pacman -S python-qtpy
```

y después:

```bash
python app.py
```

## Nota técnica: por qué el backend Qt

pywebview intenta primero Qt y después GTK. En este equipo:

- El backend **Qt** funciona (PyQt6 y PyQt6-WebEngine ya están instalados); solo
  faltaba `qtpy`, que es lo que instala `run.sh`/`pacman`.
- El backend **GTK/WebKit** falla porque `libwebkit2gtk-4.1` (del repo `extra`)
  necesita `libjxl.so.0.13`, pero hay instalado `libjxl` 0.12 (del repo
  `cachyos-extra-znver4`, que quedó desactualizado).

Si querés arreglar el backend GTK en lugar de usar Qt, actualizá el sistema:

```bash
sudo pacman -Syu
```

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
- Cerrar un proyecto lo hace el **docente** (o un responsable), y solo si no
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
- **Reservaciones**: crear (Pendiente), confirmar, cancelar; solo las Confirmadas
  bloquean el horario, los horarios contiguos se permiten y los traslapes se rechazan
  (con transacción `BEGIN IMMEDIATE` para evitar la condición de carrera).
- Motor de simulación `Cf = C0 × (1 + r/100)^t` con validaciones y redondeo a
  2 decimales, incluidos los **3 casos de referencia** de la minuta.
- **Proyectos**: ciclo Activo → Cerrado (exige resolver reservas vigentes antes de cerrar).
- **Uso efectivo**: solo el responsable del equipo registra, con hora real de inicio/fin.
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

## Notas

- El hash de contraseñas es `sha256` simple, **solo didáctico** (no usar en producción).
- El HTML puede previsualizarse en un navegador abriendo `ui/index.html`
  (usa un mock automático cuando no hay pywebview).
