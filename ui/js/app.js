/* Frontend del prototipo Laboratorio Compartido Global.
 * Habla con el backend Python vía window.pywebview.api.
 */

"use strict";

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
    listar_usuarios: async () => [],
    get_catalogo: async () => [],
    get_instituciones: async () => [],
    zonas_horarias: async () => ({}),
    listar_reservas: async () => [],
    rechazar_reserva: async () => ({ ok: true }),
    ejecutar_simulacion: async () => ({ ok: false, error: "Solo disponible en la app." }),
    listar_simulaciones: async () => [],
    consultar_resultados_proyecto: async () => ({ ok: false, error: "Solo disponible en la app." }),
    crear_reserva: async () => ({ ok: true, reserva_id: 99 }),
    confirmar_reserva: async () => ({ ok: true }),
    cancelar_reserva: async () => ({ ok: true }),
    simular: async (c0, r, t) => ({ ok: true, c0, r, t, resultado: +(c0 * Math.pow(1 + r / 100, t)).toFixed(2), resultado_exacto: c0 * Math.pow(1 + r / 100, t), formula: "Cf = C0 × (1 + r/100)^t" }),
    casos_referencia: async () => [],
    listar_proyectos: async () => [],
    crear_proyecto: async () => ({ ok: true, proyecto_id: 2 }),
    listar_participantes_proyecto: async () => [],
    actualizar_permiso_resultados: async () => ({ ok: true }),
    quitar_participante: async () => ({ ok: true }),
    cerrar_proyecto: async () => ({ ok: true }),
    registrar_uso: async () => ({ ok: true, horas: 2.0 }),
    listar_usos: async () => [],
    reporte_por_institucion: async () => [],
  };
}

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

const state = { usuario: null, proyectoPermisosId: null };

// ---------------------------------------------------------------------------
// Permisos por rol
// ---------------------------------------------------------------------------

const VISTAS_POR_ROL = {
  investigador: ["inicio", "catalogo", "reservas", "simulacion", "proyectos"],
  responsable:  ["inicio", "catalogo", "reservas", "simulacion", "proyectos", "uso", "reportes"],
  docente:      ["inicio", "catalogo", "reservas", "simulacion", "proyectos", "uso", "reportes"],
  cliente:      ["inicio", "catalogo", "reportes"],
};

const ACCIONES_POR_ROL = {
  investigador: ["crear_reserva", "cancelar_reserva", "crear_proyecto"],
  responsable:  ["crear_reserva", "confirmar_reserva", "rechazar_reserva", "cancelar_reserva", "registrar_uso", "crear_proyecto"],
  docente:      ["cerrar_proyecto", "crear_proyecto"],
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

  document.querySelectorAll(".nav__item").forEach((b) => {
    b.classList.toggle("hidden", !vistas.includes(b.dataset.view));
  });

  document.querySelectorAll(".hero__actions [data-goto]").forEach((b) => {
    b.classList.toggle("hidden", !vistas.includes(b.dataset.goto));
  });

  const panelReservas = $("panel-reservas-recientes");
  if (panelReservas) panelReservas.classList.toggle("hidden", !vistas.includes("reservas"));

  $("btn-nueva-reserva").classList.toggle("hidden", !puede("crear_reserva"));
  $("btn-registrar-uso").classList.toggle("hidden", !puede("registrar_uso"));
  $("btn-nuevo-proyecto").classList.toggle("hidden", !puede("crear_proyecto"));
}

// ---------------------------------------------------------------------------
// Tema (claro / oscuro)
// ---------------------------------------------------------------------------

const THEME_KEY = "lcg-theme";

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  try { localStorage.setItem(THEME_KEY, theme); } catch (_) {}
  const btn = $("theme-toggle");
  if (btn) {
    btn.innerHTML = ICONS[theme === "dark" ? "sun" : "moon"];
    btn.title = theme === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro";
  }
}

function initTheme() {
  let saved = "light";
  try { saved = localStorage.getItem(THEME_KEY) || "light"; } catch (_) {}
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
  proyectos: "Proyectos científicos, participantes y permisos de resultados",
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
  const filas = await api.listar_simulaciones(state.usuario?.id);
  $("sim-historial-body").innerHTML = filas.map((s) => `
    <tr>
      <td>${fmtIso(s.ejecutada_en)}</td><td>${esc(s.proyecto)}</td>
      <td>#${s.reserva_id} · ${esc(s.equipo)}</td><td>${esc(s.usuario)}</td>
      <td>${s.c0}</td><td>${s.r}</td><td>${s.t}</td><td>${s.resultado.toFixed(2)}</td>
    </tr>`).join("") || '<tr><td colspan="8" class="meta">Sin ejecuciones autorizadas para tu usuario.</td></tr>';
}

async function cargarSimulacion() {
  await llenarSelectReservas("sim-reserva");
  await llenarSelectProyectos("consulta-proyecto");
  $("consulta-resultados-msg").textContent = "";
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

$("consulta-resultados-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const proyId = parseInt($("consulta-proyecto").value, 10);
  const res = await api.consultar_resultados_proyecto(proyId, state.usuario?.id);
  if (res.ok) {
    setMsg("consulta-resultados-msg", `✔ Acceso concedido a "${res.proyecto}": ${res.simulaciones.length} ejecución(es) disponible(s).`, "ok");
  } else {
    setMsg("consulta-resultados-msg", res.error || "Acceso denegado.", "err");
  }
});

$("simulacion-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const r = await api.ejecutar_simulacion({
    usuario_id: state.usuario?.id,
    reserva_id: parseInt($("sim-reserva").value, 10),
    c0: parseFloat($("sim-c0").value),
    r: parseFloat($("sim-r").value),
    t: parseInt($("sim-t").value, 10),
  });
  if (r.ok) {
    await cargarHistorial();
    setMsg("sim-result", `${r.formula}  →  Cf = ${r.resultado.toFixed(2)} unidades  ·  valor exacto: ${r.resultado_exacto}`, "ok");
  } else {
    setMsg("sim-result", r.error || "Error", "err");
  }
});

// ---------------------------------------------------------------------------
// Proyectos y permisos de resultados (CP-02, CP-03, CP-21 a CP-26)
// ---------------------------------------------------------------------------

async function cargarProyectos() {
  const body = $("proyectos-body");
  const proyectos = await api.listar_proyectos();
  if (!proyectos.length) {
    body.innerHTML = '<tr><td colspan="6" class="meta">Sin proyectos.</td></tr>';
    return;
  }
  const cerrarVisible = puede("cerrar_proyecto");
  body.innerHTML = proyectos.map((p) => {
    const esResp = p.responsable_id === state.usuario?.id || state.usuario?.rol === "docente";
    return `
    <tr>
      <td><strong>${esc(p.nombre)}</strong><div class="meta">${esc(p.institucion_nombre || "")}</div></td>
      <td>${esc(p.descripcion || "")}${p.objetivo ? `<div class="meta">Obj: ${esc(p.objetivo)}</div>` : ""}</td>
      <td>${esc(p.responsable_nombre || "—")}</td>
      <td>${badge(p.estado)}</td>
      <td>${p.participantes}</td>
      <td>
        ${esResp ? `<button class="btn btn--soft btn--sm" data-permisos="${p.id}" data-nombre="${esc(p.nombre)}">Permisos</button> ` : ""}
        ${p.estado === "Activo" && (cerrarVisible || p.responsable_id === state.usuario?.id) ? `<button class="btn btn--ghost btn--sm" data-cerrar="${p.id}">Cerrar</button>` : ""}
      </td>
    </tr>`;
  }).join("");

  body.querySelectorAll("[data-cerrar]").forEach((b) =>
    b.addEventListener("click", () => accion("cerrar_proyecto", [parseInt(b.dataset.cerrar, 10), state.usuario?.id])));
  body.querySelectorAll("[data-permisos]").forEach((b) =>
    b.addEventListener("click", () => abrirModalPermisos(parseInt(b.dataset.permisos, 10), b.dataset.nombre)));
}

$("btn-nuevo-proyecto").addEventListener("click", async () => {
  const [instituciones, usuarios] = await Promise.all([api.get_instituciones(), api.listar_usuarios()]);
  $("proy-institucion").innerHTML = instituciones.map((i) => `<option value="${i.id}">${esc(i.nombre)} (${esc(i.pais)})</option>`).join("");
  const investigadores = usuarios.filter((u) => u.rol !== "cliente");
  $("proy-responsable").innerHTML = investigadores.map((u) =>
    `<option value="${u.id}" ${u.id === state.usuario?.id ? "selected" : ""}>${esc(u.nombre)} (${esc(u.rol)})</option>`).join("");
  $("proy-participantes-list").innerHTML = investigadores.map((u) =>
    `<label class="check-row">
      <input type="checkbox" name="proy-part" value="${u.id}" ${u.id === state.usuario?.id ? "checked" : ""} />
      <span>${esc(u.nombre)} · <span class="meta">${esc(u.pais || "")}</span></span>
    </label>`).join("");
  $("proy-nombre").value = "";
  $("proy-descripcion").value = "";
  $("proy-objetivo").value = "";
  $("proyecto-msg").textContent = "";
  openModal("modal-proyecto");
});

$("proyecto-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const seleccionados = Array.from(document.querySelectorAll('input[name="proy-part"]:checked')).map((c) => parseInt(c.value, 10));
  const r = await api.crear_proyecto({
    creador_id: state.usuario?.id,
    nombre: $("proy-nombre").value,
    descripcion: $("proy-descripcion").value,
    objetivo: $("proy-objetivo").value,
    institucion_id: parseInt($("proy-institucion").value, 10),
    responsable_id: parseInt($("proy-responsable").value, 10),
    participantes_ids: seleccionados,
  });
  if (r.ok) {
    closeModal("modal-proyecto");
    toast("✔ Proyecto creado en estado Activo.");
    await cargarProyectos();
    await cargarInicio();
  } else {
    setMsg("proyecto-msg", r.error || "Error", "err");
  }
});

async function abrirModalPermisos(proyectoId, nombreProyecto) {
  state.proyectoPermisosId = proyectoId;
  $("permisos-titulo").textContent = `Permisos · ${nombreProyecto}`;
  $("permisos-msg").textContent = "";
  const usuarios = (await api.listar_usuarios()).filter((u) => u.rol !== "cliente");
  $("permiso-usuario").innerHTML = usuarios.map((u) => `<option value="${u.id}">${esc(u.nombre)} (${esc(u.correo)})</option>`).join("");
  await refrescarTablaPermisos();
  openModal("modal-permisos");
}

async function refrescarTablaPermisos() {
  const parts = await api.listar_participantes_proyecto(state.proyectoPermisosId);
  $("permisos-body").innerHTML = parts.map((p) => `
    <tr>
      <td>${esc(p.nombre)}<div class="meta">${esc(p.correo)}</div></td>
      <td>${esc(p.rol)}</td>
      <td>${p.puede_resultados ? '<span class="tag tag--confirmada">Autorizado</span>' : '<span class="tag tag--cancelada">Sin acceso</span>'}</td>
      <td>
        <button class="btn btn--soft btn--sm" data-toggle-res="${p.usuario_id}" data-actual="${p.puede_resultados}">${p.puede_resultados ? "Revocar" : "Autorizar"}</button>
        <button class="btn btn--ghost btn--sm" data-quitar-part="${p.usuario_id}">Quitar</button>
      </td>
    </tr>`).join("") || '<tr><td colspan="4" class="meta">Sin participantes.</td></tr>';

  $("permisos-body").querySelectorAll("[data-toggle-res]").forEach((b) =>
    b.addEventListener("click", async () => {
      const uid = parseInt(b.dataset.toggleRes, 10);
      const nuevo = b.dataset.actual === "1" ? false : true;
      const r = await api.actualizar_permiso_resultados(state.proyectoPermisosId, state.usuario?.id, uid, nuevo);
      if (r.ok) { await refrescarTablaPermisos(); toast("✔ Permiso actualizado."); }
      else setMsg("permisos-msg", r.error || "Error", "err");
    }));

  $("permisos-body").querySelectorAll("[data-quitar-part]").forEach((b) =>
    b.addEventListener("click", async () => {
      const uid = parseInt(b.dataset.quitarPart, 10);
      const r = await api.quitar_participante(state.proyectoPermisosId, state.usuario?.id, uid);
      if (r.ok) { await refrescarTablaPermisos(); await cargarProyectos(); toast("✔ Participante eliminado."); }
      else setMsg("permisos-msg", r.error || "Error", "err");
    }));
}

$("permiso-agregar-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const uid = parseInt($("permiso-usuario").value, 10);
  const puedeVer = $("permiso-puede-resultados").checked;
  const r = await api.actualizar_permiso_resultados(state.proyectoPermisosId, state.usuario?.id, uid, puedeVer);
  if (r.ok) {
    await refrescarTablaPermisos();
    await cargarProyectos();
    toast("✔ Participante y permiso guardados.");
  } else {
    setMsg("permisos-msg", r.error || "Error", "err");
  }
});

// ---------------------------------------------------------------------------
// Uso efectivo y reportes
// ---------------------------------------------------------------------------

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

window.addEventListener("error", (e) => toast("⚠ Error: " + (e.message || "desconocido")));
window.addEventListener("unhandledrejection", (e) => toast("⚠ Error: " + (e.reason?.message || e.reason || "desconocido")));
