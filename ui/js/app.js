/* Frontend del prototipo Laboratorio Compartido Global.
 * Habla con el backend Python vía window.pywebview.api.
 * Incluye un mock para previsualizar el HTML en un navegador normal.
 */

"use strict";

// ---------------------------------------------------------------------------
// Iconos (SVG stroke, estilo lucide)
// ---------------------------------------------------------------------------

const ICONS = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v4M16 3v4"/></svg>',
  activity: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l3 8 4-16 3 8h4"/></svg>',
  folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><rect x="5" y="12" width="3.4" height="9" rx="1"/><rect x="10.3" y="7" width="3.4" height="14" rx="1"/><rect x="15.6" y="3" width="3.4" height="18" rx="1"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
};

function injectIcons() {
  document.querySelectorAll(".ico[data-icon]").forEach((el) => {
    const name = el.dataset.icon;
    if (ICONS[name]) el.innerHTML = ICONS[name];
  });
}

// ---------------------------------------------------------------------------
// API: puente pywebview (real) o mock (solo para previsualizar sin pywebview)
// ---------------------------------------------------------------------------

function mockApi() {
  const mockUsuarios = {
    "vanesa@lab.org": { nombre: "Vanesa Garcia Procopio", rol: "responsable" },
    "marco@lab.org": { nombre: "Marco Antonio Vásquez Cruz", rol: "investigador" },
    "luis@lab.org": { nombre: "Luis Angel Reyes Cruz", rol: "investigador" },
    "alejandra@lab.org": { nombre: "Alejandra Martinez Martinez", rol: "investigador" },
    "resp.cl@lab.org": { nombre: "Responsable Chile", rol: "responsable" },
    "resp.es@lab.org": { nombre: "Responsable España", rol: "responsable" },
    "hector@lab.org": { nombre: "Héctor Molina", rol: "cliente" },
    "mario@lab.org": { nombre: "Mario Moreno Rocha", rol: "docente" },
  };
  return {
    login: async (correo) => {
      const u = mockUsuarios[correo] || { nombre: "Vanesa Garcia Procopio", rol: "responsable" };
      return { ok: true, usuario: { ...u, correo, id: 1 } };
    },
    get_catalogo: async () => [
      { id: 1, nombre: "Espectrómetro MX-01", descripcion: "Análisis espectral UV-Vis", estado: "disponible", institucion: "Instituto de Biotecnología UTM", pais: "México", zona_horaria: "America/Mexico_City", responsable: "Vanesa Garcia Procopio" },
      { id: 2, nombre: "Microscopio MX-02", descripcion: "Microscopía de fluorescencia", estado: "disponible", institucion: "Instituto de Biotecnología UTM", pais: "México", zona_horaria: "America/Mexico_City", responsable: "Vanesa Garcia Procopio" },
      { id: 3, nombre: "Reactor CL-01", descripcion: "Reactor de síntesis a presión", estado: "disponible", institucion: "Centro de Física Aplicada", pais: "Chile", zona_horaria: "America/Santiago", responsable: "Responsable Chile" },
      { id: 4, nombre: "Cromatógrafo CL-02", descripcion: "Cromatografía líquida HPLC", estado: "en_mantenimiento", institucion: "Centro de Física Aplicada", pais: "Chile", zona_horaria: "America/Santiago", responsable: "Responsable Chile" },
      { id: 5, nombre: "Secuenciador ES-01", descripcion: "Secuenciación de nueva generación", estado: "disponible", institucion: "Instituto de Ciencias del Mar", pais: "España", zona_horaria: "Europe/Madrid", responsable: "Responsable España" },
      { id: 6, nombre: "Centrífuga ES-02", descripcion: "Ultracentrífuga refrigerada", estado: "disponible", institucion: "Instituto de Ciencias del Mar", pais: "España", zona_horaria: "Europe/Madrid", responsable: "Responsable España" },
    ],
    get_instituciones: async () => [],
    zonas_horarias: async () => ({}),
    listar_reservas: async () => [
      { id: 1, equipo: "Espectrómetro MX-01", proyecto: "Genómica comparada (demo)", solicitante: "Marco Antonio Vásquez Cruz", solicitante_id: 2, equipo_responsable_id: 1, estado: "Confirmada", inicio_utc: "2026-12-01T10:00:00+00:00", fin_utc: "2026-12-01T12:00:00+00:00" },
      { id: 2, equipo: "Reactor CL-01", proyecto: "Genómica comparada (demo)", solicitante: "Vanesa Garcia Procopio", solicitante_id: 1, equipo_responsable_id: 3, estado: "Pendiente", inicio_utc: "2026-12-01T14:00:00+00:00", fin_utc: "2026-12-01T16:00:00+00:00" },
    ],
    rechazar_reserva: async () => ({ ok: true }),
    ejecutar_simulacion: async () => ({ ok: false, error: "Solo disponible en la app." }),
    listar_simulaciones: async () => [],
    crear_reserva: async () => ({ ok: true, reserva_id: 99 }),
    confirmar_reserva: async () => ({ ok: true }),
    cancelar_reserva: async () => ({ ok: true }),
    simular: async (c0, r, t) => ({ ok: true, c0, r, t, resultado: +(c0 * Math.pow(1 + r / 100, t)).toFixed(2), resultado_exacto: c0 * Math.pow(1 + r / 100, t), formula: "Cf = C0 × (1 + r/100)^t" }),
    casos_referencia: async () => [
      { c0: 100, r: 10, t: 2, esperado: 121.0, calculado: 121.0 },
      { c0: 50, r: 20, t: 2, esperado: 72.0, calculado: 72.0 },
      { c0: 200, r: 50, t: 3, esperado: 675.0, calculado: 675.0 },
    ],
    listar_proyectos: async () => [{ id: 1, nombre: "Genómica comparada (demo)", descripcion: "Proyecto de ejemplo", estado: "Activo", participantes: 3 }],
    cerrar_proyecto: async () => ({ ok: true }),
    registrar_uso: async () => ({ ok: true, horas: 2.0 }),
    listar_usos: async () => [{ id: 1, equipo: "Espectrómetro MX-01", institucion: "Instituto de Biotecnología UTM", registrador: "Vanesa Garcia Procopio", inicio: "2026-12-01T10:00:00+00:00", fin: "2026-12-01T12:00:00+00:00", horas: 2.0 }],
    reporte_por_institucion: async () => [
      { nombre: "Instituto de Biotecnología UTM", pais: "México", usos: 1, horas_totales: 2.0 },
      { nombre: "Centro de Física Aplicada", pais: "Chile", usos: 0, horas_totales: 0 },
      { nombre: "Instituto de Ciencias del Mar", pais: "España", usos: 0, horas_totales: 0 },
    ],
  };
}

// pywebview inyecta window.pywebview.api de forma asíncrona (en un hilo aparte),
// después de que este script se ejecuta. Por eso resolvemos la API de forma
// diferida: si ya está lista, la usamos; si no, esperamos el evento
// 'pywebviewready'. El mock solo se usa al previsualizar en un navegador normal.
const mock = mockApi();
let realApi = null;

function refreshApi() {
  if (window.pywebview && window.pywebview.api && typeof window.pywebview.api.login === "function") {
    realApi = window.pywebview.api;
  }
}

refreshApi();
window.addEventListener("pywebviewready", refreshApi);

const api = new Proxy({}, {
  get(_target, prop) {
    return (realApi || mock)[prop];
  },
});

const state = { usuario: null };

// ---------------------------------------------------------------------------
// Permisos por rol (qué vistas y acciones puede usar cada perfil)
// ---------------------------------------------------------------------------

const VISTAS_POR_ROL = {
  investigador: ["inicio", "catalogo", "reservas", "simulacion", "proyectos"],
  responsable:  ["inicio", "catalogo", "reservas", "simulacion", "proyectos", "uso", "reportes"],
  docente:      ["inicio", "catalogo", "reservas", "simulacion", "proyectos", "uso", "reportes"],
  cliente:      ["inicio", "catalogo", "reportes"],
};

const ACCIONES_POR_ROL = {
  investigador: ["crear_reserva", "cancelar_reserva"],
  responsable:  ["crear_reserva", "confirmar_reserva", "rechazar_reserva", "cancelar_reserva", "registrar_uso"],
  docente:      ["cerrar_proyecto"],
  cliente:      [],
};

function puede(accion) {
  return (ACCIONES_POR_ROL[state.usuario?.rol] || []).includes(accion);
}

function vistasDelUsuario() {
  return VISTAS_POR_ROL[state.usuario?.rol] || [];
}

function aplicarPermisos() {
  const vistas = vistasDelUsuario();

  // Ocultar items del menú que el rol no puede usar.
  document.querySelectorAll(".nav__item").forEach((b) => {
    b.classList.toggle("hidden", !vistas.includes(b.dataset.view));
  });

  // Ocultar accesos del dashboard que lleven a vistas no permitidas.
  document.querySelectorAll(".hero__actions [data-goto]").forEach((b) => {
    b.classList.toggle("hidden", !vistas.includes(b.dataset.goto));
  });

  // Panel "Reservas recientes" solo si puede ver reservas.
  const panelReservas = $("panel-reservas-recientes");
  if (panelReservas) panelReservas.classList.toggle("hidden", !vistas.includes("reservas"));

  // Botones estáticos.
  $("btn-nueva-reserva").classList.toggle("hidden", !puede("crear_reserva"));
  $("btn-registrar-uso").classList.toggle("hidden", !puede("registrar_uso"));
}

// ---------------------------------------------------------------------------
// Tema (claro / oscuro)
// ---------------------------------------------------------------------------

const THEME_KEY = "lcg-theme";

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  try { localStorage.setItem(THEME_KEY, theme); } catch (_) { /* sin storage */ }
  const btn = $("theme-toggle");
  if (btn) {
    btn.innerHTML = ICONS[theme === "dark" ? "sun" : "moon"];
    btn.title = theme === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro";
  }
}

function initTheme() {
  let saved = "light";
  try { saved = localStorage.getItem(THEME_KEY) || "light"; } catch (_) { /* sin storage */ }
  applyTheme(saved);
  $("theme-toggle").addEventListener("click", () => {
    const actual = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(actual);
  });
}

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------

const $ = (id) => document.getElementById(id);

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.hidden = false;
  setTimeout(() => { t.hidden = true; }, 2600);
}

function setMsg(id, texto, tipo) {
  const p = $(id);
  p.textContent = texto;
  p.className = "msg msg--" + tipo;
}

const ROLES = { investigador: "Investigador", responsable: "Responsable", docente: "Docente", cliente: "Cliente" };
const BANDERAS = { "México": "🇲🇽", "Chile": "🇨🇱", "España": "🇪🇸" };

const BADGE = {
  disponible: "tag--disponible",
  en_mantenimiento: "tag--mantenimiento",
  Pendiente: "tag--pendiente",
  Confirmada: "tag--confirmada",
  Cancelada: "tag--cancelada",
  Rechazada: "tag--cancelada",
  Activo: "tag--activo",
  Cerrado: "tag--cerrado",
};

function badge(estado) {
  return `<span class="tag ${BADGE[estado] || "tag--confirmada"}">${esc(estado)}</span>`;
}

function fmtIso(iso) {
  if (!iso) return "—";
  return iso.replace("T", " ").replace("+00:00", "").slice(0, 16);
}

// Fecha/hora por defecto para los datetime-local (días en el futuro).
function defaultFecha(addDays, hora, min) {
  const d = new Date();
  d.setDate(d.getDate() + addDays);
  d.setHours(hora, min, 0, 0);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

// ---------------------------------------------------------------------------
// Navegación
// ---------------------------------------------------------------------------

const TITULOS = {
  inicio: "Inicio",
  catalogo: "Catálogo de equipos",
  reservas: "Reservaciones",
  simulacion: "Motor de simulación",
  proyectos: "Proyectos",
  uso: "Registro de uso efectivo",
  reportes: "Reporte por institución",
};
const SUBTITULOS = {
  inicio: "Resumen general del laboratorio compartido",
  catalogo: "Los 6 equipos del consorcio y su disponibilidad",
  reservas: "Solicitudes, confirmación y cancelación de reservas",
  simulacion: "Modelo de crecimiento exponencial Cf = C0 × (1 + r/100)^t",
  proyectos: "Proyectos científicos y su ciclo de vida",
  uso: "Registro del uso efectivo de los equipos",
  reportes: "Usos y horas atribuidos a cada institución",
};

function showView(id) {
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  $("view-" + id).classList.add("active");
  document.querySelectorAll(".nav__item").forEach((b) => b.classList.toggle("active", b.dataset.view === id));
  $("view-title").textContent = TITULOS[id] || id;
  $("view-subtitle").textContent = SUBTITULOS[id] || "";
}

document.querySelectorAll(".nav__item").forEach((btn) => {
  btn.addEventListener("click", () => { showView(btn.dataset.view); cargarVista(btn.dataset.view); });
});

document.querySelectorAll("[data-goto]").forEach((btn) => {
  btn.addEventListener("click", () => { showView(btn.dataset.goto); cargarVista(btn.dataset.goto); });
});

// ---------------------------------------------------------------------------
// Modales
// ---------------------------------------------------------------------------

function openModal(id) { $(id).hidden = false; }
function closeModal(id) { $(id).hidden = true; }

document.querySelectorAll(".modal").forEach((m) => {
  m.addEventListener("click", (e) => { if (e.target === m) m.hidden = true; });
});
document.querySelectorAll("[data-close]").forEach((b) => {
  b.addEventListener("click", () => { const m = b.closest(".modal"); if (m) m.hidden = true; });
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") document.querySelectorAll(".modal").forEach((m) => { m.hidden = true; });
});

// ---------------------------------------------------------------------------
// Login / sesión
// ---------------------------------------------------------------------------

function aplicarLogin(usuario) {
  state.usuario = usuario;
  $("login-error").hidden = true;
  $("view-login").hidden = true;
  $("view-app").hidden = false;
  $("user-name").textContent = usuario.nombre;
  $("user-rol").textContent = ROLES[usuario.rol] || usuario.rol;
  $("user-avatar").textContent = (usuario.nombre || "?").trim().charAt(0).toUpperCase();
  aplicarPermisos();
  showView("inicio");
  cargarVista("inicio");
}

async function doLogin(correo, clave) {
  const r = await api.login(correo.trim(), clave);
  if (r.ok) {
    aplicarLogin(r.usuario);
  } else {
    $("login-error").textContent = r.error || "No se pudo iniciar sesión.";
    $("login-error").hidden = false;
  }
}

$("login-form").addEventListener("submit", (e) => {
  e.preventDefault();
  doLogin($("login-correo").value, $("login-clave").value);
});

document.querySelectorAll(".demo-user").forEach((b) => {
  b.addEventListener("click", () => doLogin(b.dataset.correo, "demo123"));
});

$("btn-logout").addEventListener("click", () => {
  state.usuario = null;
  $("view-app").hidden = true;
  $("view-login").hidden = false;
});

// ---------------------------------------------------------------------------
// Vistas
// ---------------------------------------------------------------------------

async function cargarVista(id) {
  const loaders = {
    inicio: cargarInicio,
    catalogo: cargarCatalogo,
    reservas: cargarReservas,
    simulacion: cargarSimulacion,
    proyectos: cargarProyectos,
    uso: cargarUso,
    reportes: cargarReportes,
  };
  if (loaders[id]) await loaders[id]();
}

async function cargarInicio() {
  const nombre = (state.usuario?.nombre || "").split(" ")[0];
  $("dash-greeting").textContent = nombre ? `Hola, ${nombre} 👋` : "Hola 👋";

  const [equipos, reservas, proyectos, reporte] = await Promise.all([
    api.get_catalogo(), api.listar_reservas(), api.listar_proyectos(), api.reporte_por_institucion(),
  ]);

  const disponibles = equipos.filter((e) => e.estado === "disponible").length;
  $("stat-equipos").textContent = `${disponibles} / ${equipos.length}`;
  $("stat-reservas").textContent = reservas.filter((r) => ["Pendiente", "Confirmada"].includes(r.estado)).length;
  $("stat-proyectos").textContent = proyectos.filter((p) => p.estado === "Activo").length;
  const horas = reporte.reduce((s, f) => s + (f.horas_totales || 0), 0);
  $("stat-horas").textContent = horas.toFixed(1);

  const body = $("dash-reservas-body");
  const recientes = reservas.slice(0, 5);
  if (!recientes.length) {
    body.innerHTML = '<tr><td colspan="4" class="meta">Sin reservas todavía.</td></tr>';
  } else {
    body.innerHTML = recientes.map((r) => `
      <tr>
        <td>${esc(r.equipo)}</td>
        <td>${esc(r.solicitante)}</td>
        <td>${badge(r.estado)}</td>
        <td>${fmtIso(r.inicio_utc)}</td>
      </tr>`).join("");
  }
}

async function cargarCatalogo() {
  const grid = $("catalogo-grid");
  const equipos = await api.get_catalogo();
  if (!equipos.length) {
    grid.innerHTML = '<p class="lead">No hay equipos cargados.</p>';
    return;
  }
  grid.innerHTML = equipos.map((e) => `
    <div class="card">
      <div class="card__top">
        <span class="stat-card__icon" style="--c:var(--c-indigo)"><i class="ico" data-icon="grid"></i></span>
        ${badge(e.estado)}
      </div>
      <h4>${esc(e.nombre)}</h4>
      <div class="meta">${esc(e.descripcion || "")}</div>
      <div class="meta">${BANDERAS[e.pais] || ""} ${esc(e.institucion)}</div>
      <div class="meta">Responsable: ${esc(e.responsable || "—")}</div>
      <div class="meta">Zona: ${esc(e.zona_horaria)}</div>
    </div>`).join("");
  injectIcons();
}

async function cargarReservas() {
  await llenarSelectEquipos("reserva-equipo");
  await llenarSelectProyectos("reserva-proyecto");

  const body = $("reservas-body");
  const reservas = await api.listar_reservas();
  if (!reservas.length) {
    body.innerHTML = '<tr><td colspan="7" class="meta">Sin reservas.</td></tr>';
    return;
  }
  body.innerHTML = reservas.map((r) => {
    const esResponsable = r.equipo_responsable_id === state.usuario?.id;
    const esSolicitante = r.solicitante_id === state.usuario?.id;
    const showConfirmar = puede("confirmar_reserva") && esResponsable && r.estado === "Pendiente";
    const showCancelar = puede("cancelar_reserva") && ["Pendiente", "Confirmada"].includes(r.estado) && (esSolicitante || esResponsable);
    return `
    <tr>
      <td>${esc(r.equipo)}</td>
      <td>${esc(r.proyecto)}</td>
      <td>${esc(r.solicitante)}</td>
      <td>${badge(r.estado)}${r.motivo_rechazo ? `<div class="meta">Motivo: ${esc(r.motivo_rechazo)}</div>` : ""}</td>
      <td>${fmtIso(r.inicio_utc)}${(r.inicio_sedes || []).map((h) => `<div class="meta">${esc(h)}</div>`).join("")}</td>
      <td>${fmtIso(r.fin_utc)}${(r.fin_sedes || []).map((h) => `<div class="meta">${esc(h)}</div>`).join("")}</td>
      <td>
        ${showConfirmar ? `<button class="btn btn--soft btn--sm" data-confirmar="${r.id}">Confirmar</button> <button class="btn btn--ghost btn--sm" data-rechazar="${r.id}">Rechazar</button> ` : ""}
        ${showCancelar ? `<button class="btn btn--ghost btn--sm" data-cancelar="${r.id}">Cancelar</button>` : ""}
      </td>
    </tr>`;
  }).join("");

  body.querySelectorAll("[data-confirmar]").forEach((b) =>
    b.addEventListener("click", () => accion("confirmar_reserva", [parseInt(b.dataset.confirmar, 10), state.usuario?.id])));
  body.querySelectorAll("[data-rechazar]").forEach((b) =>
    b.addEventListener("click", () => {
      state.rechazoId = parseInt(b.dataset.rechazar, 10);
      $("rechazo-motivo").value = "";
      $("rechazo-msg").textContent = "";
      openModal("modal-rechazo");
    }));
  body.querySelectorAll("[data-cancelar]").forEach((b) =>
    b.addEventListener("click", () => accion("cancelar_reserva", [parseInt(b.dataset.cancelar, 10), state.usuario?.id])));
}

$("btn-nueva-reserva").addEventListener("click", () => {
  $("reserva-inicio").value = defaultFecha(1, 10, 0);
  $("reserva-fin").value = defaultFecha(1, 12, 0);
  $("reserva-msg").textContent = "";
  openModal("modal-reserva");
});

$("reserva-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const data = {
    equipo_id: parseInt($("reserva-equipo").value, 10),
    proyecto_id: parseInt($("reserva-proyecto").value, 10),
    inicio_utc: $("reserva-inicio").value,
    fin_utc: $("reserva-fin").value,
    solicitante_id: state.usuario?.id,
  };
  const r = await api.crear_reserva(data);
  if (r.ok) {
    closeModal("modal-reserva");
    form.reset();
    toast("✔ Reserva creada en estado Pendiente.");
    await cargarReservas();
  } else {
    setMsg("reserva-msg", r.error || "Error", "err");
  }
});

$("rechazo-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const r = await api.rechazar_reserva(state.rechazoId, state.usuario?.id, $("rechazo-motivo").value);
  if (r.ok) {
    closeModal("modal-rechazo");
    toast("✔ Reserva rechazada.");
    await cargarReservas();
  } else {
    setMsg("rechazo-msg", r.error || "Error", "err");
  }
});

async function llenarSelectReservas(selectId) {
  const reservas = (await api.listar_reservas()).filter((r) => r.estado === "Confirmada");
  $(selectId).innerHTML = reservas.map((r) =>
    `<option value="${r.id}">#${r.id} · ${esc(r.equipo)} · ${fmtIso(r.inicio_utc)} UTC</option>`).reverse().join("");
}

async function cargarHistorial() {
  const filas = await api.listar_simulaciones();
  $("sim-historial-body").innerHTML = filas.map((s) => `
    <tr>
      <td>${fmtIso(s.ejecutada_en)}</td><td>${esc(s.proyecto)}</td>
      <td>#${s.reserva_id} · ${esc(s.equipo)}</td><td>${esc(s.usuario)}</td>
      <td>${s.c0}</td><td>${s.r}</td><td>${s.t}</td><td>${s.resultado.toFixed(2)}</td>
    </tr>`).join("") || '<tr><td colspan="8" class="meta">Sin ejecuciones.</td></tr>';
}

async function cargarSimulacion() {
  await llenarSelectReservas("sim-reserva");
  await cargarHistorial();
  const casos = await api.casos_referencia();
  const body = $("sim-casos-body");
  body.innerHTML = casos.map((c) => {
    const ok = Math.abs(c.calculado - c.esperado) < 0.001;
    return `<tr>
      <td>${c.c0}</td><td>${c.r}</td><td>${c.t}</td>
      <td>${c.esperado.toFixed(2)}</td><td>${c.calculado.toFixed(2)}</td>
      <td>${ok ? '<span class="tag tag--confirmada">✔</span>' : '<span class="tag tag--cancelada">✘</span>'}</td>
    </tr>`;
  }).join("");
}

$("simulacion-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const r = await api.ejecutar_simulacion({
    usuario_id: state.usuario?.id,
    reserva_id: parseInt($("sim-reserva").value, 10),
    c0: parseFloat($("sim-c0").value),
    r: parseFloat($("sim-r").value),
    t: parseInt($("sim-t").value, 10),
  });
  if (r.ok) await cargarHistorial();
  if (r.ok) {
    setMsg("sim-result", `${r.formula}  →  Cf = ${r.resultado.toFixed(2)} unidades  ·  valor exacto: ${r.resultado_exacto}`, "ok");
  } else {
    setMsg("sim-result", r.error || "Error", "err");
  }
});

async function cargarProyectos() {
  const body = $("proyectos-body");
  const proyectos = await api.listar_proyectos();
  if (!proyectos.length) {
    body.innerHTML = '<tr><td colspan="5" class="meta">Sin proyectos.</td></tr>';
    return;
  }
  const cerrarVisible = puede("cerrar_proyecto");
  body.innerHTML = proyectos.map((p) => `
    <tr>
      <td>${esc(p.nombre)}</td>
      <td>${esc(p.descripcion || "")}</td>
      <td>${badge(p.estado)}</td>
      <td>${p.participantes}</td>
      <td>${p.estado === "Activo" && cerrarVisible ? `<button class="btn btn--ghost btn--sm" data-cerrar="${p.id}">Cerrar</button>` : "—"}</td>
    </tr>`).join("");
  body.querySelectorAll("[data-cerrar]").forEach((b) =>
    b.addEventListener("click", () => accion("cerrar_proyecto", [parseInt(b.dataset.cerrar, 10), state.usuario?.id])));
}

async function cargarUso() {
  await llenarSelectReservas("uso-reserva");

  const body = $("usos-body");
  const usos = await api.listar_usos();
  if (!usos.length) {
    body.innerHTML = '<tr><td colspan="7" class="meta">Sin usos registrados todavía.</td></tr>';
    return;
  }
  body.innerHTML = usos.map((u) => `
    <tr>
      <td>${u.reserva_id ? "#" + u.reserva_id : "—"}</td>
      <td>${esc(u.equipo)}</td>
      <td>${esc(u.institucion)}</td>
      <td>${esc(u.registrador)}</td>
      <td>${fmtIso(u.inicio)}</td>
      <td>${fmtIso(u.fin)}</td>
      <td>${(u.horas ?? 0).toFixed(2)}</td>
    </tr>`).join("");
}

$("btn-registrar-uso").addEventListener("click", () => {
  $("uso-inicio").value = "";
  $("uso-fin").value = "";
  $("uso-msg").textContent = "";
  openModal("modal-uso");
});

$("uso-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const data = {
    reserva_id: parseInt($("uso-reserva").value, 10),
    inicio: $("uso-inicio").value,
    fin: $("uso-fin").value,
    registrado_por: state.usuario?.id,
  };
  const r = await api.registrar_uso(data);
  if (r.ok) {
    closeModal("modal-uso");
    form.reset();
    toast(`✔ Uso registrado (${r.horas ?? "?"} h).`);
    await cargarUso();
  } else {
    setMsg("uso-msg", r.error || "Error", "err");
  }
});

async function cargarReportes() {
  const filas = await api.reporte_por_institucion();
  const max = Math.max(...filas.map((f) => f.horas_totales || 0), 1);

  const barras = $("reporte-barras");
  barras.innerHTML = filas.map((f) => {
    const horas = f.horas_totales || 0;
    const pct = Math.round((horas / max) * 100);
    return `
      <div class="bar-row">
        <div class="bar-row__head"><strong>${esc(f.nombre)}</strong><span>${horas.toFixed(2)} h</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
      </div>`;
  }).join("");

  const body = $("reporte-body");
  body.innerHTML = filas.map((f) => `
    <tr>
      <td>${BANDERAS[f.pais] || ""} ${esc(f.nombre)}</td>
      <td>${esc(f.pais)}</td>
      <td>${f.usos}</td>
      <td>${(f.horas_totales ?? 0).toFixed(2)}</td>
    </tr>`).join("");
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function llenarSelectEquipos(selectId) {
  const sel = $(selectId);
  const equipos = await api.get_catalogo();
  sel.innerHTML = equipos.map((e) => `<option value="${e.id}">${esc(e.nombre)}</option>`).join("");
}

async function llenarSelectProyectos(selectId) {
  const sel = $(selectId);
  const proyectos = await api.listar_proyectos();
  sel.innerHTML = proyectos.map((p) => `<option value="${p.id}">${esc(p.nombre)}</option>`).join("");
}

async function accion(metodo, args) {
  const r = await api[metodo](...args);
  if (r.pendiente) toast("⚠ Pendiente: " + r.mensaje);
  else if (r.ok) toast("✔ Operación realizada.");
  else toast(r.error || "Error");
  const actual = document.querySelector(".nav__item.active").dataset.view;
  await cargarVista(actual);
  if (actual !== "inicio") await cargarInicio();
}

// ---------------------------------------------------------------------------
// Arranque
// ---------------------------------------------------------------------------

injectIcons();
initTheme();
$("topbar-date").textContent = new Date().toLocaleDateString("es-MX", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

// Capturar errores no controlados y mostrarlos (útil para depurar).
window.addEventListener("error", (e) => toast("⚠ Error: " + (e.message || "desconocido")));
window.addEventListener("unhandledrejection", (e) => toast("⚠ Error: " + (e.reason?.message || e.reason || "desconocido")));
