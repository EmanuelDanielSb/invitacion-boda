/**
 * Ema & Estefy · 03.04.2027 — Invitaciones privadas con sobre animado.
 * Worker + D1. Solo entra quien tiene su enlace /i/<token>.
 *
 * PERSONALIZACIÓN RÁPIDA:
 *  - Colores y tipografías: bloque CSS (variables al principio).
 *  - Textos del evento: tabla `settings` (se editan desde /admin).
 *  - Animación del sobre: clases .scene.open / .scene.done en el CSS.
 */

import { INVITE_CSS, INVITE_JS, ICONS, envelopeScene, invitationCard, themeWrap, dateParts, splitCouple, splitEvent, cityOf } from "./diseno.js";

const COOKIE = "boda_admin";
const MAX_AGE = 60 * 60 * 8;

const SCHEMA_SQL =
  "CREATE TABLE IF NOT EXISTS guests (id INTEGER PRIMARY KEY AUTOINCREMENT, token TEXT NOT NULL UNIQUE, display_name TEXT NOT NULL, greeting TEXT, seats INTEGER NOT NULL DEFAULT 2, contact TEXT, status TEXT NOT NULL DEFAULT 'pending', attending_count INTEGER, kids_count INTEGER, dietary TEXT, message TEXT, responded_at TEXT, revoked INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')));" +
  "CREATE INDEX IF NOT EXISTS idx_guests_token ON guests(token);" +
  "CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);" +
  "INSERT INTO settings (key, value) VALUES ('couple','Ema & Estefy'),('date_iso','2027-04-03'),('date_text','03 · 04 · 2027'),('venue','Casa de la Cultura · Restaurante La Bunica'),('address','Ceremonia civil 12:30 h — Casa de la Cultura, Parla (CP 28982). Celebración 14:00 h — Restaurante La Bunica, Leganés (CP 28914).'),('ceremony','12:30 h · Ceremonia civil — Casa de la Cultura, Parla'),('party','14:00 h · Celebración — Restaurante La Bunica, Leganés'),('deadline','2027-03-06'),('note',''),('public_landing','0') ON CONFLICT(key) DO NOTHING;";

/* ---------------- Imágenes propias del diseño ----------------
 * Se buscan en public/img/ con estos nombres (cualquiera de las extensiones).
 * Las que no existan se sustituyen por el diseño dibujado por defecto.
 */
const IMAGE_NAMES = [
  "fondo", "sobre", "sobre-detras", "sobre-detras-bolsillo", "forro",
  "tarjeta", "tarjeta-arriba", "tarjeta-centro", "tarjeta-abajo", "tarjeta-sobre",
];
const IMAGE_EXTS = ["webp", "jpg", "jpeg", "png", "avif"];
let imagesReady;
async function findImages(env, origin) {
  const found = {};
  if (!env.ASSETS) return found;
  const checks = [];
  for (const name of IMAGE_NAMES) {
    for (const ext of IMAGE_EXTS) {
      const path = "/img/" + name + "." + ext;
      checks.push(env.ASSETS.fetch(new Request(origin + path)).then(function (res) {
        if (res.body) res.body.cancel();
        return res.ok ? { name: name, path: path } : null;
      }).catch(function () { return null; }));
    }
  }
  const results = await Promise.all(checks);
  for (const r of results) if (r && !found[r.name]) found[r.name] = r.path;
  return found;
}
function getImages(env, origin) {
  // Se calcula una vez por instancia del Worker (tras publicar imágenes nuevas, se recalcula solo).
  if (!imagesReady) imagesReady = findImages(env, origin).catch(function () { imagesReady = undefined; return {}; });
  return imagesReady;
}

let schemaReady;
async function ensureSchema(env) {
  if (!schemaReady) {
    schemaReady = env.DB.exec(SCHEMA_SQL).then(function () {
      // Bases de datos creadas antes de añadir el campo de niños.
      return env.DB.exec("ALTER TABLE guests ADD COLUMN kids_count INTEGER;").catch(function () {});
    }).catch(function (e) {
      schemaReady = undefined;
      throw e;
    });
  }
  return schemaReady;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const p = url.pathname;
    try {
      await ensureSchema(env);
      if (p === "/robots.txt") return new Response("User-agent: *\nDisallow: /\n", { headers: { "content-type": "text/plain" } });
      if (p === "/") return landing(env);
      if (p === "/admin") return page("Panel", adminShell(), 200, true);
      if (p.indexOf("/i/") === 0) return inviteRoute(request, env, p.slice(3));
      if (p.indexOf("/api/admin/") === 0) return adminApi(request, env, p.slice(11));
      return page("No encontrado", '<div class="plain"><h1>Página no encontrada</h1></div>', 404);
    } catch (e) {
      return page("Error", '<div class="plain"><h1>Algo salió mal</h1><p>Inténtalo de nuevo en un momento.</p></div>', 500);
    }
  },
};

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

function newToken() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  let out = "";
  for (let i = 0; i < b.length; i++) out += b[i].toString(16).padStart(2, "0");
  return out;
}

function json(data, status, headers) {
  const h = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow", "referrer-policy": "no-referrer" };
  if (headers) for (const k in headers) h[k] = headers[k];
  return new Response(JSON.stringify(data), { status: status || 200, headers: h });
}

function page(title, body, status, bare, extraCss) {
  const html =
    '<!doctype html><html lang="es"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">' +
    '<meta name="robots" content="noindex, nofollow"><meta name="theme-color" content="#c3d8bd">' +
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Jost:wght@400;500&family=Pinyon+Script&display=swap">' +
    "<title>" + esc(title) + "</title><style>" + CSS + (extraCss || "") + "</style></head><body>" +
    (bare ? '<main class="wrap">' + body + "</main>" : body) +
    "</body></html>";
  return new Response(html, {
    status: status || 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow",
      "referrer-policy": "no-referrer",
      "x-frame-options": "DENY",
    },
  });
}

async function getSettings(env) {
  const res = await env.DB.prepare("SELECT key, value FROM settings").all();
  const o = {};
  const rows = res.results || [];
  for (let i = 0; i < rows.length; i++) o[rows[i].key] = rows[i].value;
  return o;
}

function fmtDate(iso) {
  if (!iso) return "";
  const d = new Date(iso + (iso.length === 10 ? "T12:00:00Z" : ""));
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

async function hmacHex(secret, msg) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg));
  const bytes = new Uint8Array(sig);
  let out = "";
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, "0");
  return out;
}

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

function readCookie(request, name) {
  const parts = (request.headers.get("cookie") || "").split(";");
  for (let i = 0; i < parts.length; i++) {
    const kv = parts[i].trim().split("=");
    if (kv[0] === name) return kv.slice(1).join("=");
  }
  return null;
}

async function isAdmin(request, env) {
  const secret = env.ADMIN_SECRET || env.ADMIN_PASSWORD;
  if (!secret) return false;
  const c = readCookie(request, COOKIE);
  if (!c) return false;
  return safeEqual(c, await hmacHex(secret, "admin-v1"));
}

async function landing(env) {
  const s = await getSettings(env);
  const head = s.public_landing === "1"
    ? '<p class="kicker">' + esc(s.couple) + '</p><h1 class="display">' + esc(s.date_text || fmtDate(s.date_iso)) + "</h1>"
    : '<p class="kicker">Invitación privada</p><h1 class="display">Solo por invitación</h1>';
  return page("Invitación privada",
    '<div class="plain">' + head +
    '<div class="card"><p>Para ver tu invitación y confirmar tu asistencia, abre el <strong>enlace personal</strong> que te enviamos.</p>' +
    '<p class="muted">Si no lo encuentras, escríbenos y te lo reenviamos.</p></div></div>');
}

function invalidLink() {
  return page("Enlace no válido",
    '<div class="plain"><p class="kicker">Invitación privada</p><h1 class="display">Este enlace no es válido</h1>' +
    '<div class="card"><p>Comprueba que lo copiaste completo. Si el problema sigue, escríbenos.</p></div></div>', 404);
}

/* ---------------- Invitación con sobre animado ---------------- */

// Música de fondo (empieza al abrir el sobre).
const MUSIC_URL = "https://cdn.pixabay.com/audio/2022/05/27/audio_180873748b.mp3";

// Fila del horario: icono, hora, lugar y enlace a Google Maps.
function timelineRow(text, icon) {
  if (!text) return "";
  const e = splitEvent(text);
  const map = e.where ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(e.where) : "";
  return '<div class="row"><span class="ev-icon">' + (ICONS[icon] || "") + '</span><div><p class="when">' + esc(e.when) + "</p>" +
    (e.where ? '<p class="where">' + esc(e.where) + "</p>" : "") +
    (map ? '<a class="map-link" href="' + esc(map) + '" target="_blank" rel="noopener">Cómo llegar</a>' : "") + "</div></div>";
}

// Enlace "Añadir a Google Calendar" (de la hora de la ceremonia hasta 10 h después).
function calendarLink(s, target) {
  if (!target) return "";
  const start = new Date(target);
  if (isNaN(start.getTime())) return "";
  const fmt = function (d) { return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); };
  const end = new Date(start.getTime() + 10 * 3600 * 1000);
  const details = [s.ceremony, s.party].filter(Boolean).join("\n");
  return "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    "&text=" + encodeURIComponent("Boda " + (s.couple || "")) +
    "&dates=" + fmt(start) + "/" + fmt(end) +
    "&details=" + encodeURIComponent(details) +
    "&location=" + encodeURIComponent(splitEvent(s.ceremony).where);
}

// Fecha y hora de la cuenta atrás: date_iso + la primera hora que aparezca en "ceremonia" (hora de Madrid).
function countdownTarget(s) {
  if (!s.date_iso || !/^\d{4}-\d{2}-\d{2}$/.test(s.date_iso)) return "";
  const m = /(\d{1,2}):(\d{2})/.exec(s.ceremony || "");
  const hh = m ? m[1].padStart(2, "0") : "12";
  const mm = m ? m[2] : "00";
  const month = parseInt(s.date_iso.slice(5, 7), 10);
  const offset = month >= 4 && month <= 10 ? "+02:00" : "+01:00";
  return s.date_iso + "T" + hh + ":" + mm + ":00" + offset;
}

async function inviteRoute(request, env, token) {
  if (!token || !/^[a-f0-9]{16,64}$/i.test(token)) return invalidLink();
  const guest = await env.DB.prepare("SELECT * FROM guests WHERE token = ? AND revoked = 0").bind(token).first();
  if (!guest) return invalidLink();

  const s = await getSettings(env);
  const closed = s.deadline ? new Date(s.deadline + "T23:59:59Z") < new Date() : false;

  if (request.method === "POST") {
    if (closed) return page("Plazo cerrado", '<div class="plain"><h1 class="display">El plazo ya cerró</h1><p>Escríbenos y lo gestionamos.</p></div>', 403);
    const f = await request.formData();
    const attending = String(f.get("attending") || "");
    if (attending !== "si" && attending !== "no") {
      return page("Falta tu respuesta", '<div class="plain"><h1 class="display">Falta tu respuesta</h1><p><a href="/i/' + esc(token) + '">Volver</a></p></div>', 400);
    }
    let adults = 0;
    let kids = 0;
    if (attending === "si") {
      adults = parseInt(String(f.get("count") || "1"), 10);
      if (!isFinite(adults) || adults < 1) adults = 1;
      if (adults > guest.seats) adults = guest.seats;
      if (String(f.get("kids") || "") === "si") {
        kids = parseInt(String(f.get("kids_count") || "0"), 10);
        if (!isFinite(kids) || kids < 0) kids = 0;
        if (kids > guest.seats - adults) kids = guest.seats - adults;
      }
    }
    await env.DB.prepare("UPDATE guests SET status=?, attending_count=?, kids_count=?, dietary=?, message=?, responded_at=datetime('now') WHERE id=?")
      .bind(attending === "si" ? "confirmed" : "declined", adults + kids, kids, String(f.get("dietary") || "").slice(0, 500), String(f.get("message") || "").slice(0, 1000), guest.id)
      .run();
    return new Response(null, { status: 303, headers: { location: "/i/" + token + "?ok=1", "cache-control": "no-store" } });
  }

  const ok = new URL(request.url).searchParams.get("ok") === "1";
  const responded = guest.status !== "pending";
  const name = guest.greeting || guest.display_name;

  let summary = "";
  if (responded) {
    summary = '<div class="card done"><p class="tag">' + (guest.status === "confirmed" ? "Asistencia confirmada" : "No podrás venir") + "</p>";
    if (guest.status === "confirmed") {
      const k = guest.kids_count || 0;
      const a = (guest.attending_count || 0) - k;
      summary += '<p class="big">' + a + " " + (a === 1 ? "adulto" : "adultos") + (k ? " · " + k + " " + (k === 1 ? "niño" : "niños") : "") + "</p>";
    }
    if (guest.dietary) summary += '<p class="muted">Alergias / menú: ' + esc(guest.dietary) + "</p>";
    if (guest.message) summary += '<p class="muted">Tu mensaje: ' + esc(guest.message) + "</p>";
    summary += "</div>";
  }

  let form;
  if (closed) {
    form = '<div class="card"><p>El plazo de confirmación ya cerró. Escríbenos si necesitas cambiar algo.</p></div>';
  } else {
    const prevKids = guest.kids_count || 0;
    const prevAdults = guest.attending_count == null ? null : guest.attending_count - prevKids;
    let opts = "";
    for (let i = 1; i <= guest.seats; i++) {
      opts += '<option value="' + i + '"' + (prevAdults === i ? " selected" : "") + ">" + i + "</option>";
    }
    let kidOpts = "";
    for (let i = 1; i < guest.seats; i++) {
      kidOpts += '<option value="' + i + '"' + (prevKids === i ? " selected" : "") + ">" + i + "</option>";
    }
    const kidsBlock = guest.seats < 2 ? "" :
      '<fieldset class="kids-q"><legend>¿Os acompañarán niños?</legend>' +
      '<label class="opt"><input type="radio" name="kids" value="si"' + (prevKids > 0 ? " checked" : "") + '><span>Sí, llevamos a los peques</span></label>' +
      '<label class="opt"><input type="radio" name="kids" value="no"' + (prevKids > 0 ? "" : " checked") + '><span>No, iremos sin niños</span></label>' +
      '<label class="field kids">¿Cuántos niños?<select name="kids_count">' + kidOpts + "</select></label>" +
      "</fieldset>";
    form =
      '<form method="post" action="/i/' + esc(token) + '" class="card rsvp">' +
      '<p class="tag">Confirma tu asistencia</p>' +
      '<fieldset><legend>¿Podrás acompañarnos?</legend>' +
      '<label class="opt"><input type="radio" name="attending" value="si" required' + (guest.status === "confirmed" ? " checked" : "") + '><span>Sí, allí estaré</span></label>' +
      '<label class="opt"><input type="radio" name="attending" value="no"' + (guest.status === "declined" ? " checked" : "") + '><span>No podré ir</span></label>' +
      "</fieldset>" +
      '<label class="field">Número de adultos<select name="count">' + opts + "</select></label>" +
      kidsBlock +
      '<p class="muted seats">Tenéis ' + guest.seats + " " + (guest.seats === 1 ? "plaza" : "plazas") + " en total, contando adultos y niños.</p>" +
      '<label class="field">Alergias o menú especial<input type="text" name="dietary" maxlength="500" value="' + esc(guest.dietary || "") + '" placeholder="Opcional"></label>' +
      '<label class="field">Un mensaje para los novios<textarea name="message" rows="3" maxlength="1000" placeholder="Opcional">' + esc(guest.message || "") + "</textarea></label>" +
      '<button type="submit">' + (responded ? "Actualizar respuesta" : "Enviar confirmación") + "</button></form>";
  }

  const target = countdownTarget(s);
  const imgs = await getImages(env, new URL(request.url).origin);
  const d = dateParts(s.date_iso);
  const names = splitCouple(s.couple);
  const city = cityOf(s.ceremony);
  const cal = calendarLink(s, target);

  // Tras enviar el formulario (?ok=1) no se repite la animación del sobre.
  const scene = ok ? "" : envelopeScene({ names: names, guestName: name, couple: s.couple, d: d, city: city });

  const details =
    '<div class="invite" id="invite">' +
    invitationCard({ names: names, guestName: name, d: d, dateText: s.date_text, ceremony: s.ceremony, party: s.party }) +
    '<section class="details" id="detalles">' +
    (ok ? '<div class="card thanks" id="gracias"><p class="script-big">¡Gracias!</p><p>Tu respuesta quedó guardada. Puedes cambiarla cuando quieras desde este mismo enlace.</p></div>' : "") +
    '<div class="card countdown-card" id="countdownCard"' + (target ? ' data-target="' + esc(target) + '"' : " hidden") + ">" +
    '<p class="tag">Falta muy poco</p>' +
    '<div class="countdown" id="countdown">' +
    '<div><b id="cd_d">00</b><span>Días</span></div><div><b id="cd_h">00</b><span>Horas</span></div>' +
    '<div><b id="cd_m">00</b><span>Min</span></div><div><b id="cd_s">00</b><span>Seg</span></div>' +
    "</div></div>" +
    '<h2 class="section-title">El gran día</h2>' +
    '<div class="card day">' + timelineRow(s.ceremony, "rings") + timelineRow(s.party, "toast") +
    (cal ? '<a class="ghost-btn" href="' + esc(cal) + '" target="_blank" rel="noopener">Añadir al calendario</a>' : "") +
    "</div>" +
    (s.note ? '<div class="card note"><p>' + esc(s.note) + "</p></div>" : "") +
    '<h2 class="section-title">¿Nos acompañas?</h2>' +
    summary + form +
    (ok ? '<a class="again" href="/i/' + esc(token) + '">Volver a abrir el sobre</a>' : "") +
    '<p class="foot">Invitación privada · No compartas tu enlace</p>' +
    "</section></div>" +
    '<audio id="music" loop preload="none"><source src="' + MUSIC_URL + '" type="audio/mpeg"></audio>' +
    '<button type="button" class="music-btn" id="musicBtn" aria-label="Pausar o reproducir la música" hidden>🔊</button>' +
    "<noscript><style>.scene{display:none}.invite,.inv-card{opacity:1!important;transform:none!important}</style></noscript>" +
    "<script>" + INVITE_JS + "</script>";

  return page("Invitación · " + (s.couple || "Nuestra boda"), themeWrap(imgs, scene + details), 200, false, INVITE_CSS);
}

/* ---------------- API de administración ---------------- */

async function adminApi(request, env, action) {
  const method = request.method;

  if (action === "login" && method === "POST") {
    const body = await request.json().catch(function () { return {}; });
    const expected = String(env.ADMIN_PASSWORD || "");
    if (!expected || !safeEqual(String(body.password || ""), expected)) return json({ error: "Contraseña incorrecta" }, 401);
    const value = await hmacHex(env.ADMIN_SECRET || env.ADMIN_PASSWORD, "admin-v1");
    return json({ ok: true }, 200, { "set-cookie": COOKIE + "=" + value + "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=" + MAX_AGE });
  }

  if (!(await isAdmin(request, env))) return json({ error: "No autorizado" }, 401);

  if (action === "logout" && method === "POST") {
    return json({ ok: true }, 200, { "set-cookie": COOKIE + "=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0" });
  }

  if (action === "guests" && method === "GET") {
    const res = await env.DB.prepare("SELECT * FROM guests WHERE revoked = 0 ORDER BY display_name COLLATE NOCASE").all();
    const origin = new URL(request.url).origin;
    const rows = res.results || [];
    return json({
      guests: rows.map(function (g) {
        const o = {};
        for (const k in g) o[k] = g[k];
        o.link = origin + "/i/" + g.token;
        return o;
      }),
    });
  }

  if (action === "guests" && method === "POST") {
    const b = await request.json().catch(function () { return {}; });
    const name = String(b.display_name || "").trim().slice(0, 120);
    if (!name) return json({ error: "Falta el nombre" }, 400);
    let seats = parseInt(b.seats, 10);
    if (!isFinite(seats)) seats = 1;
    seats = Math.min(Math.max(seats, 1), 20);
    const token = newToken();
    await env.DB.prepare("INSERT INTO guests (token, display_name, greeting, seats, contact) VALUES (?,?,?,?,?)")
      .bind(token, name, String(b.greeting || "").trim().slice(0, 120) || null, seats, String(b.contact || "").trim().slice(0, 200) || null).run();
    return json({ ok: true, token: token, link: new URL(request.url).origin + "/i/" + token });
  }

  if (action === "revoke" && method === "POST") {
    const b = await request.json().catch(function () { return {}; });
    const id = parseInt(b.id, 10);
    if (!id) return json({ error: "id inválido" }, 400);
    await env.DB.prepare("UPDATE guests SET revoked = 1 WHERE id = ?").bind(id).run();
    return json({ ok: true });
  }

  if (action === "settings" && method === "GET") {
    return json({ settings: await getSettings(env) });
  }

  if (action === "settings" && method === "POST") {
    const b = await request.json().catch(function () { return {}; });
    const stmt = env.DB.prepare("INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value");
    const keys = ["couple", "date_iso", "date_text", "venue", "address", "ceremony", "party", "deadline", "note", "public_landing"];
    const batch = [];
    for (let i = 0; i < keys.length; i++) if (b[keys[i]] !== undefined) batch.push(stmt.bind(keys[i], String(b[keys[i]]).slice(0, 1000)));
    if (batch.length) await env.DB.batch(batch);
    return json({ ok: true });
  }

  if (action === "export.csv" && method === "GET") {
    const res = await env.DB.prepare("SELECT display_name, seats, status, attending_count, kids_count, dietary, message, responded_at FROM guests WHERE revoked = 0 ORDER BY display_name").all();
    const rows = res.results || [];
    const lines = ["invitado,plazas,estado,asistentes,niños,alergias,mensaje,respondido"];
    for (let i = 0; i < rows.length; i++) {
      const g = rows[i];
      const cells = [g.display_name, g.seats, g.status, g.attending_count == null ? "" : g.attending_count, g.kids_count == null ? "" : g.kids_count, g.dietary == null ? "" : g.dietary, g.message == null ? "" : g.message, g.responded_at == null ? "" : g.responded_at];
      lines.push(cells.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(","));
    }
    return new Response("\uFEFF" + lines.join("\n"), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="confirmaciones.csv"', "cache-control": "no-store" } });
  }

  return json({ error: "Acción no encontrada" }, 404);
}

function adminShell() {
  return [
    '<h1 class="display">Panel de invitaciones</h1>',
    '<div id="login" class="card"><label class="field">Contraseña<input type="password" id="pass" autocomplete="current-password"></label>',
    '<button id="btnLogin">Entrar</button><p class="muted" id="loginMsg"></p></div>',
    '<div id="panel" hidden>',
    '<div class="card"><h2>Datos del evento</h2>',
    '<label class="field">Nombres de los novios<input id="s_couple"></label>',
    '<label class="field">Fecha para mostrar (ej. 03 · 04 · 2027)<input id="s_date_text"></label>',
    '<label class="field">Fecha ISO (AAAA-MM-DD)<input id="s_date"></label>',
    '<label class="field">Ceremonia<input id="s_ceremony"></label>',
    '<label class="field">Celebración<input id="s_party"></label>',
    '<label class="field">Nota para los invitados<textarea id="s_note" rows="2"></textarea></label>',
    '<label class="field">Fecha límite de confirmación<input id="s_deadline"></label>',
    '<button id="btnSaveSettings">Guardar</button> <span class="muted" id="settingsMsg"></span></div>',
    '<div class="card"><h2>Nuevo invitado</h2>',
    '<label class="field">Nombre o familia<input id="g_name" placeholder="Familia Pérez"></label>',
    '<label class="field">Saludo personalizado<input id="g_greeting" placeholder="Ana y Luis"></label>',
    '<label class="field">Plazas<input id="g_seats" type="number" min="1" max="20" value="2"></label>',
    '<label class="field">Contacto (opcional)<input id="g_contact"></label>',
    '<button id="btnAdd">Crear enlace</button><div id="newLink" class="muted"></div></div>',
    '<div class="card"><h2>Invitados</h2>',
    '<p><a href="/api/admin/export.csv">Descargar CSV</a> · <button id="btnLogout" class="link">Salir</button></p>',
    '<div class="tablewrap"><table id="tbl"><thead><tr><th>Invitado</th><th>Plazas</th><th>Estado</th><th>Asisten</th><th>Niños</th><th>Enlace</th><th></th></tr></thead><tbody></tbody></table></div>',
    "</div></div>",
    "<script>",
    'const $ = (id) => document.getElementById(id);',
    'const api = async (path, opts) => {',
    '  const res = await fetch("/api/admin/" + path, Object.assign({ credentials: "same-origin" }, opts || {}));',
    '  if (res.status === 401) { $("panel").hidden = true; $("login").hidden = false; throw new Error("401"); }',
    '  return res;',
    '};',
    'const post = (path, body) => api(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body || {}) });',
    'async function loadSettings() {',
    '  const s = (await (await api("settings")).json()).settings || {};',
    '  const map = { s_couple: "couple", s_date_text: "date_text", s_date: "date_iso", s_ceremony: "ceremony", s_party: "party", s_note: "note", s_deadline: "deadline" };',
    '  for (const id in map) $(id).value = s[map[id]] || "";',
    '}',
    'async function load() {',
    '  const data = await (await api("guests")).json();',
    '  $("login").hidden = true; $("panel").hidden = false;',
    '  const tb = $("tbl").querySelector("tbody"); tb.innerHTML = "";',
    '  for (const g of data.guests) {',
    '    const tr = document.createElement("tr");',
    '    const add = (text) => { const td = document.createElement("td"); td.textContent = text; tr.appendChild(td); };',
    '    const estado = g.status === "confirmed" ? "Confirmado" : g.status === "declined" ? "No asiste" : "Pendiente";',
    '    add(g.display_name); add(g.seats); add(estado); add(g.attending_count == null ? "" : g.attending_count); add(g.kids_count == null ? "" : g.kids_count);',
    '    const tdLink = document.createElement("td");',
    '    const inp = document.createElement("input"); inp.readOnly = true; inp.value = g.link; inp.onclick = function () { this.select(); };',
    '    tdLink.appendChild(inp); tr.appendChild(tdLink);',
    '    const tdBtn = document.createElement("td");',
    '    const btn = document.createElement("button"); btn.className = "link"; btn.textContent = "Revocar";',
    '    btn.onclick = async () => { if (!confirm("¿Revocar el enlace de " + g.display_name + "?")) return; await post("revoke", { id: g.id }); load(); };',
    '    tdBtn.appendChild(btn); tr.appendChild(tdBtn); tb.appendChild(tr);',
    '  }',
    '}',
    '$("btnLogin").onclick = async () => { try { const r = await post("login", { password: $("pass").value }); if (!r.ok) throw new Error(); $("loginMsg").textContent = ""; await load(); await loadSettings(); } catch (e) { $("loginMsg").textContent = "Contraseña incorrecta"; } };',
    '$("pass").addEventListener("keydown", (e) => { if (e.key === "Enter") $("btnLogin").click(); });',
    '$("btnAdd").onclick = async () => {',
    '  const data = await (await post("guests", { display_name: $("g_name").value, greeting: $("g_greeting").value, seats: $("g_seats").value, contact: $("g_contact").value })).json();',
    '  const box = $("newLink"); box.textContent = "";',
    '  if (data.error) { box.textContent = data.error; return; }',
    '  const label = document.createElement("span"); label.textContent = "Enlace creado: ";',
    '  const inp = document.createElement("input"); inp.readOnly = true; inp.value = data.link; inp.onclick = function () { this.select(); };',
    '  box.appendChild(label); box.appendChild(inp);',
    '  $("g_name").value = ""; $("g_greeting").value = ""; $("g_contact").value = ""; load();',
    '};',
    '$("btnSaveSettings").onclick = async () => {',
    '  await post("settings", { couple: $("s_couple").value, date_text: $("s_date_text").value, date_iso: $("s_date").value, ceremony: $("s_ceremony").value, party: $("s_party").value, note: $("s_note").value, deadline: $("s_deadline").value });',
    '  $("settingsMsg").textContent = "Guardado"; setTimeout(() => { $("settingsMsg").textContent = ""; }, 2000);',
    '};',
    '$("btnLogout").onclick = async () => { await post("logout"); $("panel").hidden = true; $("login").hidden = false; };',
    'load().then(loadSettings).catch(() => {});',
    "</script>",
  ].join("");
}

/* ---------------- Estilos (aquí se toca todo el diseño) ---------------- */

const CSS =
  ":root{" +
  "--ink:#2f3a31;--muted:#7b8578;--line:#e1e8dc;--bg:#f5f8f2;--paper:#fffffc;" +
  "--gold:#b7a06e;--gold-deep:#8a7446;--sage:#86a882;--blush:#e9d6cf;" +
  "--serif:'Cormorant Garamond',ui-serif,Georgia,'Times New Roman',serif;" +
  "--sans:'Jost',ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}" +
  "*{box-sizing:border-box}" +
  "body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 var(--serif);-webkit-font-smoothing:antialiased}" +
  ".wrap{max-width:640px;margin:0 auto;padding:40px 20px 60px}" +
  ".plain{max-width:560px;margin:0 auto;padding:60px 20px}" +
  ".display{font-size:clamp(2rem,7vw,3rem);line-height:1.05;font-weight:400;letter-spacing:.01em;margin:.1em 0 .35em}" +
  ".kicker{font-family:var(--sans);text-transform:uppercase;letter-spacing:.28em;font-size:.66rem;color:var(--gold-deep);margin:0}" +
  ".to{font-size:1.05rem;color:var(--muted);margin:.2em 0 0}.to strong{color:var(--ink);font-weight:600}" +
  ".muted{color:var(--muted);font-size:.9rem}.big{font-size:1.5rem;margin:.2em 0}" +
  "h2{font-family:var(--sans);font-size:.8rem;text-transform:uppercase;letter-spacing:.16em;color:var(--muted);margin:0 0 1em;font-weight:600}" +
  ".card{background:var(--paper);border:1px solid var(--line);border-radius:16px;padding:22px;margin:0 0 16px;box-shadow:0 1px 2px rgba(80,60,30,.04)}" +
  ".card.ok{border-color:#cfe0cf;background:#f4faf4}.card.done{border-color:var(--blush);background:#fffaf8}.card.note{background:#fdf8ef}" +
  ".tag{font-family:var(--sans);font-size:.68rem;text-transform:uppercase;letter-spacing:.18em;color:var(--gold-deep);margin:0 0 .5em}" +
  "fieldset{border:0;padding:0;margin:0 0 16px}legend{font-size:1rem;margin-bottom:.6em;padding:0}" +
  ".opt{display:flex;gap:.7em;align-items:center;padding:.6em .8em;margin-bottom:.5em;border:1px solid var(--line);border-radius:12px;cursor:pointer;transition:border-color .2s,background .2s}" +
  ".opt:hover{border-color:var(--gold)}.opt input{accent-color:var(--gold-deep)}" +
  ".field{display:block;margin:0 0 14px;font-family:var(--sans);font-size:.78rem;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}" +
  ".field input,.field select,.field textarea{display:block;width:100%;margin-top:.4em;padding:.7em .8em;border:1px solid var(--line);border-radius:10px;font:1rem var(--serif);color:var(--ink);background:#fff;text-transform:none;letter-spacing:0}" +
  ".field input:focus,.field select:focus,.field textarea:focus{outline:2px solid var(--gold);outline-offset:1px}" +
  "button{font-family:var(--sans);font-size:.8rem;letter-spacing:.14em;text-transform:uppercase;padding:.9em 1.6em;border-radius:999px;border:1px solid var(--gold-deep);background:var(--gold-deep);color:#fff;cursor:pointer;transition:transform .15s,background .2s}" +
  "button:hover{background:var(--gold)}button:active{transform:scale(.98)}" +
  "button.link{background:none;border:0;color:var(--gold-deep);text-decoration:underline;padding:0;text-transform:none;letter-spacing:0;font-size:.85rem}" +
  "a{color:var(--gold-deep)}" +
  ".timeline{padding:6px 22px}.timeline .row{display:flex;gap:14px;padding:14px 0;border-bottom:1px solid var(--line)}" +
  ".timeline .row:last-child{border-bottom:0}.dot{width:8px;height:8px;border-radius:50%;background:var(--gold);margin-top:.55em;flex:0 0 8px}" +
  ".when{margin:0;font-size:1.02rem}" +
  ".foot{text-align:center;font-family:var(--sans);color:var(--muted);font-size:.66rem;letter-spacing:.14em;text-transform:uppercase;padding:18px 0 0}" +
  ".tablewrap{overflow-x:auto}table{width:100%;border-collapse:collapse;font-family:var(--sans);font-size:.8rem}" +
  "th,td{text-align:left;padding:.55em .4em;border-bottom:1px solid var(--line);vertical-align:middle}" +
  "th{font-size:.66rem;text-transform:uppercase;letter-spacing:.1em;color:var(--muted)}" +
  "td input{width:100%;min-width:210px;border:1px solid var(--line);border-radius:6px;padding:.35em .45em;font:inherit;font-size:.72rem}" +
  /* --- niños, cuenta atrás, música --- */
  ".kids{display:none;margin-top:10px}.kids-q:has(input[value=si]:checked) .kids{display:block}" +
  ".seats{margin:-4px 0 16px}" +
  ".where{margin:0;color:var(--muted);font-size:.95rem}" +
  ".music-btn{position:fixed;right:20px;bottom:20px;z-index:40;width:46px;height:46px;padding:0;border-radius:50%;letter-spacing:0;font-size:1.1rem;" +
  "background:var(--paper);color:var(--gold-deep);border:1px solid var(--line);box-shadow:0 6px 18px rgba(90,65,30,.15)}" +
  ".music-btn:hover{background:#fdf8ef}.music-btn[hidden]{display:none}" +
  "[hidden]{display:none!important}" +
  "";
