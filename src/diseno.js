/**
 * Diseño de la invitación: sobre animado + tarjeta + estilos.
 *
 * Secuencia al pulsar "Abrir invitación" (ver INVITE_JS):
 *   1. El sobre gira y muestra la parte de atrás.
 *   2. El lacre se rompe.
 *   3. La solapa se abre y deja ver el forro estampado.
 *   4. La tarjeta sale del sobre.
 *   5. El sobre cae, la tarjeta se coloca al frente y hay confeti.
 *   6. Aparece la invitación completa con los detalles y el formulario.
 *
 * Colores: variables de :root en INVITE_CSS (--stage = fondo verde pastel,
 * --wax = lacre, --liner = forro del sobre).
 */

/* ---------------- utilidades ---------------- */

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

const MONTHS_SHORT = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];

export function dateParts(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const d = new Date(iso + "T12:00:00Z");
  if (isNaN(d.getTime())) return null;
  const opt = { timeZone: "UTC" };
  return {
    weekday: d.toLocaleDateString("es-ES", Object.assign({ weekday: "long" }, opt)),
    day: String(d.getUTCDate()),
    month: d.toLocaleDateString("es-ES", Object.assign({ month: "long" }, opt)),
    year: String(d.getUTCFullYear()),
    short: iso.slice(8, 10) + "." + iso.slice(5, 7) + "." + iso.slice(0, 4),
    stamp: iso.slice(8, 10) + " " + MONTHS_SHORT[d.getUTCMonth()],
  };
}

// "Ema & Estefy" → ["Ema", "Estefy"]
export function splitCouple(couple) {
  const parts = String(couple || "").split(/\s+(?:&|y)\s+/);
  return parts.length === 2 && parts[0] && parts[1] ? parts : [String(couple || "")];
}

// "12:30 h · Ceremonia civil — Casa de la Cultura, Parla" → { when, where }
export function splitEvent(text) {
  const parts = String(text || "").split(" — ");
  return { when: parts[0] || "", where: parts.slice(1).join(" — ") };
}

// Ciudad = lo que va después de la última coma del lugar de la ceremonia.
export function cityOf(text) {
  const where = splitEvent(text).where;
  const i = where.lastIndexOf(",");
  return (i >= 0 ? where.slice(i + 1) : where).trim();
}

function monogram(names) {
  if (names.length === 2) return esc(names[0].charAt(0)) + "<i>&amp;</i>" + esc(names[1].charAt(0));
  return esc(names[0].charAt(0));
}

function namesHtml(names) {
  if (names.length === 2) return "<span>" + esc(names[0]) + "</span><em>&amp;</em><span>" + esc(names[1]) + "</span>";
  return "<span>" + esc(names[0]) + "</span>";
}

/* ---------------- ilustraciones (SVG originales) ---------------- */

function stampSvg(initials, year) {
  return (
    '<svg viewBox="0 0 60 74" aria-hidden="true">' +
    '<rect width="60" height="74" fill="#9dbd98"/>' +
    '<rect x="3.5" y="3.5" width="53" height="67" fill="none" stroke="#f3ead8" stroke-opacity=".55" stroke-width=".7"/>' +
    '<path d="M15 61C21 49 29 37 45 21" stroke="#f3ead8" stroke-width="1.1" fill="none"/>' +
    '<g fill="#f3ead8">' +
    '<ellipse cx="18.5" cy="50" rx="1.8" ry="5" transform="rotate(-25 18.5 50)"/>' +
    '<ellipse cx="25" cy="54" rx="1.8" ry="5" transform="rotate(62 25 54)"/>' +
    '<ellipse cx="24.5" cy="40.5" rx="1.8" ry="5" transform="rotate(-15 24.5 40.5)"/>' +
    '<ellipse cx="31" cy="44.5" rx="1.8" ry="5" transform="rotate(68 31 44.5)"/>' +
    '<ellipse cx="31.5" cy="31" rx="1.8" ry="5" transform="rotate(-5 31.5 31)"/>' +
    '<ellipse cx="38.5" cy="35" rx="1.8" ry="5" transform="rotate(74 38.5 35)"/>' +
    '<ellipse cx="44.5" cy="20" rx="1.7" ry="4.6" transform="rotate(40 44.5 20)"/>' +
    "</g>" +
    '<circle cx="36" cy="26.5" r="1.9" fill="#d8bd84"/><circle cx="22" cy="46" r="1.7" fill="#d8bd84"/>' +
    '<text x="8" y="14" font-family="Georgia,serif" font-size="7" fill="#f3ead8">' + initials + "</text>" +
    '<text x="30" y="68" text-anchor="middle" font-family="Georgia,serif" font-size="6" letter-spacing="1.5" fill="#f3ead8">' + esc(year) + "</text>" +
    "</svg>"
  );
}

function postmarkSvg(city, d) {
  const wave = function (y) { return '<path d="M64 ' + y + 'q6-4 12 0t12 0 12 0 12 0 12 0" stroke-width="1.2"/>'; };
  return (
    '<svg viewBox="0 0 130 64" aria-hidden="true" fill="none" stroke="currentColor">' +
    '<defs><path id="pmTop" d="M9 32a23 23 0 0 1 46 0"/><path id="pmBot" d="M8 32a24 24 0 0 0 48 0"/></defs>' +
    '<circle cx="32" cy="32" r="28" stroke-width="1.2"/><circle cx="32" cy="32" r="20" stroke-width=".8"/>' +
    '<g fill="currentColor" stroke="none" font-family="ui-sans-serif,system-ui,sans-serif" font-size="5.4" letter-spacing="1.3">' +
    '<text><textPath href="#pmTop" startOffset="50%" text-anchor="middle">CON AMOR</textPath></text>' +
    '<text><textPath href="#pmBot" startOffset="50%" text-anchor="middle">' + esc((city || "").toUpperCase()) + "</textPath></text>" +
    "</g>" +
    '<g fill="currentColor" stroke="none" font-family="Georgia,serif" text-anchor="middle">' +
    '<text x="32" y="31" font-size="7">' + esc(d ? d.stamp : "") + "</text>" +
    '<text x="32" y="40" font-size="6.5">' + esc(d ? d.year : "") + "</text>" +
    "</g>" +
    wave(18) + wave(27) + wave(36) + wave(45) +
    "</svg>"
  );
}

const SPRIG =
  '<svg class="sprig" viewBox="0 0 120 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1">' +
  '<path d="M4 12h40M76 12h40"/>' +
  '<path d="M44 12c3-5 8-6 11-6-1 3-5 6-11 6zM44 12c3 5 8 6 11 6-1-3-5-6-11-6z"/>' +
  '<path d="M76 12c-3-5-8-6-11-6 1 3 5 6 11 6zM76 12c-3 5-8 6-11 6 1-3 5-6 11-6z"/>' +
  '<path d="M24 12c2-3 5-4 7-4-1 2-4 4-7 4zM14 12c2 3 5 4 7 4-1-2-4-4-7-4z"/>' +
  '<path d="M96 12c-2-3-5-4-7-4 1 2 4 4 7 4zM106 12c-2 3-5 4-7 4 1-2 4-4 7-4z"/>' +
  '<circle cx="60" cy="12" r="2.2" fill="currentColor" stroke="none"/>' +
  "</svg>";

export const ICONS = {
  rings:
    '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true">' +
    '<circle cx="12.5" cy="19" r="7"/><circle cx="19.5" cy="19" r="7"/><path d="M12.5 6.5l2.4 2.8-2.4 2.8-2.4-2.8z"/></svg>',
  toast:
    '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true">' +
    '<path d="M7.5 5.5h6l-.8 8a2.2 2.2 0 0 1-4.4 0z" transform="rotate(-12 10.5 12)"/>' +
    '<path d="M18.5 5.5h6l-.8 8a2.2 2.2 0 0 1-4.4 0z" transform="rotate(12 21.5 12)"/>' +
    '<path d="M11 17v8M8 25.5h6M21 17v8M18 25.5h6M16 3v2M12.5 3.8l1 1.5M19.5 3.8l-1 1.5"/></svg>',
};

/* ---------------- piezas HTML ---------------- */

/**
 * Sobre animado (pantalla completa).
 * c = { names, guestName, couple, d, city }
 */
export function envelopeScene(c) {
  const mono = monogram(c.names);
  const front =
    '<div class="env-face">' +
    '<div class="stamp"><div class="stamp-in">' + stampSvg(mono.replace("<i>&amp;</i>", "&amp;"), c.d ? c.d.year : "") + "</div></div>" +
    '<div class="postmark">' + postmarkSvg(c.city, c.d) + "</div>" +
    '<div class="addr">' +
    '<p class="addr-for">Para</p>' +
    '<p class="addr-name">' + esc(c.guestName) + "</p>" +
    '<p class="addr-line">' + esc(c.couple) + (c.d ? " · " + c.d.short : "") + "</p>" +
    "</div></div>";

  const mini =
    '<div class="mini-card"><div class="mini-in">' +
    '<div class="mini-mono">' + mono + "</div>" +
    '<p class="mini-names">' + namesHtml(c.names) + "</p>" +
    '<p class="mini-date">' + esc(c.d ? c.d.short : "") + "</p>" +
    (c.city ? '<p class="mini-city">' + esc(c.city) + "</p>" : "") +
    "</div></div>";

  return (
    '<div class="scene" id="scene">' +
    '<p class="scene-kicker">Tienes una invitación</p>' +
    '<div class="env-stage">' +
    '<div class="envelope" id="env" role="button" tabindex="0" aria-label="Abrir el sobre de tu invitación">' +
    '<div class="env-parts">' +
    '<div class="pocket-back"><div class="liner"></div></div>' +
    '<div class="pocket-front"><span class="fold-l"></span><span class="fold-r"></span><span class="fold-b"></span></div>' +
    '<div class="flap-wrap"><div class="flap"><div class="liner"></div></div></div>' +
    '<div class="wax"><span>' + mono + "</span></div>" +
    front +
    "</div>" +
    mini +
    "</div></div>" +
    '<p class="scene-to">Para <b>' + esc(c.guestName) + "</b></p>" +
    '<button type="button" class="open-btn" id="openBtn">Abrir invitación</button>' +
    '<p class="scene-hint">o toca el sobre</p>' +
    "</div>"
  );
}

/**
 * Tarjeta de invitación grande (cabecera de la página).
 * c = { names, guestName, d, dateText, ceremony, party }
 */
export function invitationCard(c) {
  const ev = function (text) {
    if (!text) return "";
    const e = splitEvent(text);
    return '<div><p class="ev-when">' + esc(e.when) + "</p>" + (e.where ? '<p class="ev-where">' + esc(e.where) + "</p>" : "") + "</div>";
  };
  const date = c.d
    ? '<div class="date-block"><span class="dw">' + esc(c.d.weekday) + '</span><span class="dd">' + esc(c.d.day) + '</span><span class="dm">' + esc(c.d.month) + "</span></div>" +
      '<p class="dy">' + esc(c.d.year) + "</p>"
    : '<p class="dy">' + esc(c.dateText) + "</p>";
  return (
    '<header class="hero">' +
    '<article class="inv-card"><div class="inv-in">' +
    '<div class="mono">' + monogram(c.names) + "</div>" +
    '<p class="inv-kicker">Junto a sus familias</p>' +
    '<h1 class="names">' + namesHtml(c.names) + "</h1>" +
    '<p class="inv-lead">tienen la alegría de invitaros a celebrar su boda</p>' +
    date +
    SPRIG +
    '<div class="inv-events">' + ev(c.ceremony) + ev(c.party) + "</div>" +
    '<p class="inv-to"><span>Con todo nuestro cariño para</span><b>' + esc(c.guestName) + "</b></p>" +
    "</div></article>" +
    '<a class="scroll-cue" href="#detalles">Detalles y confirmación</a>' +
    "</header>"
  );
}

/**
 * Envuelve la página con las imágenes propias que haya en public/img.
 * imgs = { fondo, sobre, forro, tarjeta, "tarjeta-sobre" } → rutas (o ausentes)
 */
export function themeWrap(imgs, html) {
  const vars = [];
  const cls = ["theme"];
  const preload = [];
  const add = function (key, varName) {
    if (!imgs[key]) return;
    vars.push("--img-" + varName + ":url('" + imgs[key] + "')");
    cls.push("has-" + varName);
  };
  add("fondo", "fondo");
  add("sobre", "sobre");
  add("forro", "forro");
  add("tarjeta", "tarjeta");
  add("tarjeta-sobre", "tarjeta-mini");
  add("sobre-detras", "sobre-back");
  add("sobre-detras-bolsillo", "sobre-bolsillo");
  if (imgs["tarjeta-arriba"] && imgs["tarjeta-abajo"]) {
    add("tarjeta-arriba", "tarjeta-arriba");
    add("tarjeta-abajo", "tarjeta-abajo");
    add("tarjeta-centro", "tarjeta-centro");
    cls.push("has-tarjeta-partes");
  }
  if (imgs.sobre) preload.push(imgs.sobre);
  else if (imgs["sobre-detras"]) preload.push(imgs["sobre-detras"]);
  if (imgs.fondo) preload.push(imgs.fondo);
  return (
    preload.map(function (p) { return '<link rel="preload" as="image" href="' + esc(p) + '">'; }).join("") +
    '<div class="' + cls.join(" ") + '"' +
    (vars.length ? ' style="' + esc(vars.join(";")) + '"' : "") +
    (imgs.sobre || imgs["sobre-detras"] ? ' data-sobre="' + esc(imgs.sobre || imgs["sobre-detras"]) + '"' : "") +
    ">" + html + "</div>"
  );
}

/* ---------------- texturas ---------------- */

const NOISE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .35 0 0 0 0 .28 0 0 0 0 .2 0 0 0 .07 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

const LINER =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='56' viewBox='0 0 56 56'%3E%3Cg fill='none' stroke='%23ffffff' stroke-width='1' opacity='.6'%3E%3Cpath d='M28 6c-6 6-6 14 0 20 6-6 6-14 0-20z'/%3E%3Cpath d='M28 26v9'/%3E%3Cpath d='M0 34c6 6 14 6 20 0-6-6-14-6-20 0zM36 34c6 6 14 6 20 0-6-6-14-6-20 0z'/%3E%3C/g%3E%3Cg fill='%23ffffff' opacity='.6'%3E%3Ccircle cx='28' cy='47' r='1.6'/%3E%3Ccircle cx='0' cy='6' r='1.2'/%3E%3Ccircle cx='56' cy='6' r='1.2'/%3E%3C/g%3E%3C/svg%3E\")";

/* ---------------- estilos ---------------- */

export const INVITE_CSS = `
:root{--stage:#c3d8bd;--stage-deep:#a9c4a2;--green-ink:#3e5a43;--wax:#7fa27a;--liner:#86a882;--ivory:#fffefa;--script:'Pinyon Script','Snell Roundhand','Apple Chancery',cursive}
body.locked{overflow:hidden}
body{font-variant-numeric:lining-nums}

/* ===== escena del sobre ===== */
.scene{position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px;padding:24px 16px;overflow:hidden;
  background:radial-gradient(80% 60% at 50% 42%,rgba(255,255,255,.45),transparent 70%),${NOISE},linear-gradient(170deg,#dceadb 0%,var(--stage) 55%,var(--stage-deep) 100%);
  transition:opacity .9s ease,visibility .9s}
.scene.done{opacity:0;visibility:hidden;pointer-events:none}
.scene-kicker{font-family:var(--sans);font-size:.72rem;letter-spacing:.34em;text-transform:uppercase;color:var(--green-ink);margin:0;transition:opacity .4s}
.scene-hint{font-family:var(--sans);font-size:.66rem;letter-spacing:.2em;text-transform:uppercase;color:rgba(62,90,67,.75);margin:-12px 0 0;transition:opacity .4s}
.open-btn{background:#fff;border-color:#fff;color:var(--green-ink);box-shadow:0 10px 24px rgba(62,90,67,.22);transition:opacity .4s,transform .15s,background .2s}
.open-btn:hover{background:#fff}
.scene.opening .scene-kicker,.scene.opening .scene-hint,.scene.opening .open-btn{opacity:0;pointer-events:none}

.env-stage{perspective:1400px;transition:transform .9s cubic-bezier(.4,0,.2,1)}
.scene.s-flap .env-stage{transform:translateY(22%)}
.scene.s-present .env-stage{transform:translateY(8%)}
.envelope{position:relative;width:min(88vw,440px,calc((100vh - 90px) * .62));aspect-ratio:1.48/1;font-size:clamp(10px,3.6vw,18px);cursor:pointer;outline:none}
.envelope:focus-visible{outline:2px solid var(--green-ink);outline-offset:10px;border-radius:6px}
.scene:not(.opening) .envelope{animation:float 5s ease-in-out infinite}
@keyframes float{0%,100%{transform:translateY(0) rotate(-1.2deg)}50%{transform:translateY(-9px) rotate(.6deg)}}

.env-parts{position:absolute;inset:0;transition:transform .9s cubic-bezier(.5,0,.75,0),opacity .6s ease .25s}
.scene.s-present .env-parts{transform:translateY(95%) rotate(5deg);opacity:0}

/* parte de atrás: interior, bolsillo, solapa */
.pocket-back{position:absolute;inset:0;z-index:1;border-radius:.45em;background:linear-gradient(180deg,#eef0e8,#e3e7da);
  box-shadow:0 1.6em 3em rgba(52,82,56,.28),0 .3em .8em rgba(52,82,56,.16);overflow:hidden}
.liner{background:${LINER},linear-gradient(160deg,#a3c19e,var(--liner));background-size:2.6em 2.6em,cover}
.pocket-back .liner{position:absolute;left:5%;right:5%;top:0;height:70%;clip-path:polygon(0 0,100% 0,100% 32%,50% 100%,0 32%)}
.pocket-front{position:absolute;inset:0;z-index:3;filter:drop-shadow(0 -.06em .14em rgba(60,45,25,.22))}
.pocket-front span{position:absolute;inset:0;border-radius:.45em}
.fold-l{clip-path:polygon(0 0,51% 55%,0 100%);background:linear-gradient(100deg,#f8f8f3,#eceee5)}
.fold-r{clip-path:polygon(100% 0,49% 55%,100% 100%);background:linear-gradient(260deg,#f8f8f3,#eceee5)}
.fold-b{clip-path:polygon(0 100%,50% 45%,100% 100%);background:${NOISE},linear-gradient(0deg,#fdfdfa,#f1f2eb)}
.flap-wrap{position:absolute;left:0;right:0;top:0;height:60%;z-index:5;filter:drop-shadow(0 .16em .22em rgba(60,45,25,.25));transition:z-index 0s linear .45s}
.flap{position:absolute;inset:0;clip-path:polygon(0 0,100% 0,50% 100%);border-radius:.45em .45em 0 0;background:${NOISE},linear-gradient(180deg,#fdfdf9,#eef0e7);
  transform-origin:50% 0;transform:perspective(60em) rotateX(0deg);transition:transform .85s cubic-bezier(.45,.05,.3,1)}
.flap .liner{position:absolute;inset:7% 7% 0;clip-path:polygon(0 0,100% 0,50% 100%);opacity:0;transition:opacity 0s linear .42s}
.scene.s-flap .flap{transform:perspective(60em) rotateX(180deg)}
.scene.s-flap .flap .liner{opacity:1}
.scene.s-flap .flap-wrap{z-index:1}

/* lacre */
.wax{position:absolute;left:50%;top:60%;z-index:6;width:3.7em;height:3.7em;margin:-1.85em 0 0 -1.85em;display:flex;align-items:center;justify-content:center;
  border-radius:48% 52% 45% 55%/54% 46% 54% 46%;color:#f6faf3;font-family:var(--serif);font-size:1em;letter-spacing:.05em;
  background:radial-gradient(circle at 34% 28%,#a9c7a3 0%,var(--wax) 46%,#57785a 100%);
  box-shadow:0 .25em .5em rgba(40,70,45,.4),inset 0 -.12em .2em rgba(0,0,0,.25),inset 0 .1em .15em rgba(255,255,255,.18);
  transition:transform .55s cubic-bezier(.3,1.6,.5,1),opacity .4s ease .18s}
.wax::before{content:"";position:absolute;inset:.42em;border-radius:50%;border:1px solid rgba(246,250,243,.45);box-shadow:inset 0 0 .4em rgba(0,0,0,.2)}
.wax span{position:relative;font-size:1.05em;text-shadow:0 1px 0 rgba(0,0,0,.25)}
.wax i,.mini-mono i,.mono i{font-style:italic;font-size:.8em;opacity:.8;margin:0 .1em}
.scene.s-seal .wax{transform:scale(1.18) rotate(-10deg);opacity:0}

/* parte delantera: destinatario, sello, matasellos */
.env-face{position:absolute;inset:0;z-index:10;border-radius:.45em;overflow:hidden;
  background:${NOISE},linear-gradient(165deg,#fefefb 0%,#f1f3ea 100%);
  box-shadow:0 1.6em 3em rgba(52,82,56,.28),0 .3em .8em rgba(52,82,56,.16),inset 0 0 0 1px rgba(255,255,255,.7)}
.scene.s-back .env-face{display:none}
.addr{position:absolute;left:10%;right:10%;top:42%;text-align:center}
.addr p{margin:0}
.addr-for{font-family:var(--sans);font-size:.6em;letter-spacing:.34em;text-transform:uppercase;color:var(--muted)}
.addr-name{font-family:var(--script);font-size:2.5em;line-height:1.2;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 .2em}
.addr-line{display:inline-block;font-family:var(--sans);font-size:.56em;letter-spacing:.26em;text-transform:uppercase;color:var(--muted);padding-top:.7em;border-top:1px solid rgba(140,115,70,.35)}
.stamp{position:absolute;right:6%;top:8%;width:3.6em;height:4.4em;padding:.3em;transform:rotate(3deg);filter:drop-shadow(0 .06em .1em rgba(0,0,0,.2));
  background:radial-gradient(circle at center,transparent .16em,#fbf7ee .18em) -.2em -.2em/.4em .4em}
.stamp-in,.stamp svg{display:block;width:100%;height:100%}
.postmark{position:absolute;right:15%;top:10%;width:7.4em;color:rgba(46,52,86,.5);transform:rotate(-9deg);pointer-events:none}
.postmark svg{display:block;width:100%}

/* tarjeta pequeña dentro del sobre */
.mini-card{position:absolute;left:6%;right:6%;top:6%;bottom:8%;z-index:2;border-radius:.15em;background:${NOISE},var(--ivory);
  box-shadow:0 .2em .6em rgba(60,45,25,.2);transition:transform 1s cubic-bezier(.35,.1,.25,1),box-shadow .9s}
.mini-in{position:absolute;inset:.55em;border:1px solid rgba(179,154,103,.55);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.mini-in::before{content:"";position:absolute;inset:.22em;border:1px solid rgba(179,154,103,.28)}
.mini-mono{font-family:var(--serif);font-size:.78em;letter-spacing:.1em;color:var(--gold-deep);border:1px solid rgba(179,154,103,.6);border-radius:50%;width:2.7em;height:2.7em;display:flex;align-items:center;justify-content:center;margin-bottom:.3em}
.mini-names{font-family:var(--script);font-size:2.1em;line-height:1.05;margin:0;color:var(--ink)}
.mini-names em{font-family:var(--serif);font-style:italic;font-size:.5em;color:var(--gold-deep);margin:0 .35em;vertical-align:.25em}
.mini-date{font-family:var(--sans);font-size:.62em;letter-spacing:.36em;color:var(--ink);margin:.8em 0 0;padding-left:.36em}
.mini-city{font-family:var(--sans);font-size:.5em;letter-spacing:.32em;text-transform:uppercase;color:var(--muted);margin:.45em 0 0}
.scene.s-pull .mini-card{transform:translateY(-104%)}
.scene.s-present .mini-card{z-index:8;transform:translateY(-4%) scale(1.14);box-shadow:0 1.6em 3.6em rgba(52,82,56,.3)}

/* confeti (lo anima INVITE_JS) */
.confetti{position:fixed;inset:0;pointer-events:none;z-index:60;overflow:hidden;perspective:600px}
.cf{position:absolute;display:block;width:.6em;height:.9em;margin:-.45em 0 0 -.3em;border-radius:.1em;will-change:transform,opacity;box-shadow:inset 0 0 0 .5px rgba(0,0,0,.04)}
.cf-circle{width:.6em;height:.6em;border-radius:50%}
.cf-petal{width:.8em;height:.8em;border-radius:0 70% 0 70%}
.cf-streamer{width:.25em;height:1.6em;border-radius:.15em}
.cf-heart{width:auto;height:auto;background:none;box-shadow:none;font-size:inherit;line-height:1;font-family:system-ui,sans-serif}

/* ===== página de la invitación ===== */
.invite{opacity:0;transition:opacity 1s ease}
.invite.show{opacity:1}
.hero{position:relative;display:flex;flex-direction:column;align-items:center;padding:56px 16px 84px;
  background:${NOISE},linear-gradient(175deg,#dceadb 0%,var(--stage) 70%,var(--stage-deep) 100%)}
.hero::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:44px;background:var(--bg);clip-path:ellipse(75% 100% at 50% 100%)}
.inv-card{position:relative;z-index:1;width:min(100%,460px);padding:14px;background:${NOISE},var(--ivory);
  box-shadow:0 1px 1px rgba(0,0,0,.05),0 14px 30px rgba(52,82,56,.18),0 42px 80px rgba(52,82,56,.2);
  opacity:0;transform:translateY(28px) scale(.97);transition:transform 1.1s cubic-bezier(.2,.8,.2,1) .1s,opacity 1s ease .1s}
.invite.show .inv-card{opacity:1;transform:none}
.inv-in{position:relative;border:1px solid rgba(179,154,103,.6);padding:42px 24px 34px;text-align:center}
.inv-in::before{content:"";position:absolute;inset:5px;border:1px solid rgba(179,154,103,.3);pointer-events:none}
.mono{width:64px;height:64px;margin:0 auto 20px;border-radius:50%;border:1px solid var(--gold);display:flex;align-items:center;justify-content:center;
  font-family:var(--serif);font-size:1.2rem;letter-spacing:.08em;color:var(--gold-deep);box-shadow:0 0 0 4px var(--ivory),0 0 0 5px rgba(179,154,103,.35)}
.inv-kicker{font-family:var(--sans);font-size:.66rem;letter-spacing:.34em;text-transform:uppercase;color:var(--muted);margin:0 0 4px}
.names{font-family:var(--script);font-weight:400;font-size:clamp(3.1rem,14vw,4.5rem);line-height:1;margin:.1em 0 .1em;color:var(--ink);display:flex;flex-direction:column;align-items:center}
.names em{font-family:var(--serif);font-style:italic;font-size:.4em;line-height:1.3;color:var(--gold-deep)}
.inv-lead{font-style:italic;font-size:1.18rem;line-height:1.4;color:var(--muted);margin:.5em auto 1.4em;max-width:18em}
.date-block{display:flex;align-items:center;justify-content:center;gap:16px;font-family:var(--sans);text-transform:uppercase;letter-spacing:.24em;font-size:.7rem}
.date-block .dw,.date-block .dm{min-width:88px;padding:9px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.date-block .dd{font-family:var(--serif);font-size:3.4rem;letter-spacing:0;line-height:1;color:var(--gold-deep)}
.dy{font-family:var(--sans);letter-spacing:.5em;font-size:.76rem;margin:10px 0 0;padding-left:.5em}
.sprig{display:block;width:124px;height:auto;margin:22px auto;color:var(--gold)}
.inv-events{display:grid;gap:14px;margin-bottom:26px}
.inv-events p{margin:0}
.ev-when{font-family:var(--sans);font-size:.68rem;letter-spacing:.2em;text-transform:uppercase;color:var(--gold-deep)}
.ev-where{font-size:1.12rem}
.inv-to{margin:0;padding-top:20px;border-top:1px solid var(--line)}
.inv-to span{display:block;font-family:var(--sans);font-size:.62rem;letter-spacing:.24em;text-transform:uppercase;color:var(--muted)}
.inv-to b{display:block;font-family:var(--script);font-weight:400;font-size:2.2rem;line-height:1.25;color:var(--ink)}
.scroll-cue{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:8px;margin-top:30px;
  font-family:var(--sans);font-size:.68rem;letter-spacing:.26em;text-transform:uppercase;color:var(--green-ink);text-decoration:none}
.scroll-cue::after{content:"";width:1px;height:30px;background:linear-gradient(var(--green-ink),transparent);transform-origin:top;animation:cue 2.2s ease-in-out infinite}
@keyframes cue{0%,100%{transform:scaleY(.4)}50%{transform:scaleY(1)}}

.details{max-width:560px;margin:0 auto;padding:12px 16px 80px}
.details .card{border-radius:4px;border-color:#e9e0d0;box-shadow:0 1px 2px rgba(80,60,30,.05),0 10px 30px rgba(80,60,30,.06)}
.center{text-align:center}
.section-title{font-family:var(--script);font-weight:400;font-size:2.5rem;line-height:1.1;text-align:center;margin:30px 0 10px;color:var(--ink);text-transform:none;letter-spacing:0}
.countdown-card{text-align:center;padding:24px 18px}
.countdown{display:flex;justify-content:center;gap:6px}
.countdown div{flex:1;max-width:96px;position:relative}
.countdown div+div::before{content:"";position:absolute;left:-3px;top:18%;bottom:30%;width:1px;background:var(--line)}
.countdown b{display:block;font-size:2.3rem;font-weight:500;line-height:1.1;color:var(--gold-deep)}
.countdown span{font-family:var(--sans);font-size:.6rem;letter-spacing:.18em;text-transform:uppercase;color:var(--muted)}
.day .row{display:flex;gap:16px;align-items:flex-start;padding:16px 0;border-bottom:1px solid var(--line)}
.day .row:last-of-type{border-bottom:0}
.ev-icon{flex:0 0 44px;width:44px;height:44px;border-radius:50%;background:#f3eee4;color:var(--gold-deep);display:flex;align-items:center;justify-content:center}
.ev-icon svg{width:24px;height:24px}
.day .when{font-size:1.15rem;margin:0}
.day .where{margin:0;color:var(--muted)}
.map-link{display:inline-block;margin-top:4px;font-family:var(--sans);font-size:.64rem;letter-spacing:.16em;text-transform:uppercase}
.ghost-btn{display:block;text-align:center;margin:10px 0 2px;padding:.9em 1.4em;border:1px solid var(--gold-deep);border-radius:999px;
  font-family:var(--sans);font-size:.72rem;letter-spacing:.18em;text-transform:uppercase;text-decoration:none;color:var(--gold-deep);transition:background .2s,color .2s}
.ghost-btn:hover{background:var(--gold-deep);color:#fff}
.thanks{text-align:center}
.script-big{font-family:var(--script);font-size:3.2rem;line-height:1.1;margin:0;color:var(--gold-deep)}
.rsvp .opt{border-radius:4px}
.rsvp .opt:has(input:checked){border-color:var(--gold);background:#fbf6ec}
.rsvp .field input,.rsvp .field select,.rsvp .field textarea{border-radius:4px}
.rsvp button[type=submit]{width:100%;margin-top:6px}
.again{display:block;text-align:center;margin-top:10px;font-family:var(--sans);font-size:.64rem;letter-spacing:.16em;text-transform:uppercase}

/* ===== imágenes propias (public/img) ===== */
/* fondo detrás del sobre y de la tarjeta */
.has-fondo .scene,.has-fondo .hero{background:linear-gradient(rgba(255,255,255,.12),rgba(255,255,255,.04)),var(--img-fondo) center/cover no-repeat}
/* frente del sobre: la imagen sustituye al papel, al sello y al matasellos; el nombre se escribe encima */
.has-sobre .env-face{background:var(--img-sobre) center/cover no-repeat}
.has-sobre .stamp,.has-sobre .postmark{display:none}
.has-sobre .addr{text-shadow:0 1px 0 rgba(255,255,255,.55)}
/* parte de atrás del sobre con el color de tu sobre (--env-tone se calcula desde la imagen) */
.has-sobre .pocket-back{background:linear-gradient(180deg,color-mix(in srgb,var(--env-tone,#efe4d2) 96%,#000),color-mix(in srgb,var(--env-tone,#efe4d2) 90%,#000))}
.has-sobre .fold-l{background:linear-gradient(100deg,color-mix(in srgb,var(--env-tone,#efe4d2) 88%,#fff),color-mix(in srgb,var(--env-tone,#efe4d2) 97%,#000))}
.has-sobre .fold-r{background:linear-gradient(260deg,color-mix(in srgb,var(--env-tone,#efe4d2) 88%,#fff),color-mix(in srgb,var(--env-tone,#efe4d2) 97%,#000))}
.has-sobre .fold-b{background:${NOISE},linear-gradient(0deg,color-mix(in srgb,var(--env-tone,#efe4d2) 70%,#fff),color-mix(in srgb,var(--env-tone,#efe4d2) 92%,#fff))}
.has-sobre .flap{background:${NOISE},linear-gradient(180deg,color-mix(in srgb,var(--env-tone,#efe4d2) 72%,#fff),var(--env-tone,#efe4d2))}
/* forro */
.has-forro .liner{background:var(--img-forro) center/cover no-repeat}
/* tarjeta: la imagen es el papel; el texto se escribe encima */
.has-tarjeta .inv-card{background:var(--img-tarjeta) center/cover no-repeat}
.has-tarjeta .inv-in{border-color:transparent}
.has-tarjeta .inv-in::before{display:none}
.has-tarjeta .mono{box-shadow:none}
.has-tarjeta .mini-card{background:var(--img-tarjeta) center/cover no-repeat}
.has-tarjeta-mini .mini-card{background:var(--img-tarjeta-mini) center/cover no-repeat}
.has-tarjeta .mini-in,.has-tarjeta-mini .mini-in{border-color:transparent}
.has-tarjeta .mini-in::before,.has-tarjeta-mini .mini-in::before{display:none}

/* sobre visto por detrás (sobre-detras.jpg): la solapa y el bolsillo son recortes de tu imagen */
.scene-to{display:none;margin:-6px 0 0;text-align:center;font-family:var(--sans);font-size:.66rem;letter-spacing:.3em;text-transform:uppercase;color:var(--green-ink);transition:opacity .4s}
.scene-to b{display:block;font-family:var(--script);font-weight:400;font-size:2.4rem;line-height:1.15;letter-spacing:0;text-transform:none;color:var(--ink)}
.scene.opening .scene-to{opacity:0}
.has-sobre-back:not(.has-sobre) .scene-to{display:block}
.has-sobre-back:not(.has-sobre) .env-face{display:none}
.has-sobre-back .pocket-front span{display:none}
.has-sobre-back .pocket-front{filter:drop-shadow(0 -.04em .1em rgba(50,80,55,.22))}
.has-sobre-back .pocket-front::before{content:"";position:absolute;inset:0;border-radius:.45em;
  background:var(--img-sobre-bolsillo,var(--img-sobre-back)) center/100% 100% no-repeat;clip-path:polygon(0 0,30% 50%,70% 50%,100% 0,100% 100%,0 100%)}
.has-sobre-back .flap-wrap{height:100%;filter:drop-shadow(0 .04em .08em rgba(50,80,55,.16))}
.has-sobre-back .flap{clip-path:polygon(0 0,100% 0,100% 3%,54% 70.5%,50% 73.5%,46% 70.5%,0 3%);background:var(--img-sobre-back) center/100% 100% no-repeat}
.has-sobre-back .flap .liner{inset:4% 7% 30% 7%}
.has-sobre-back .wax{top:68%}
/* tarjeta grande en tres partes: flores arriba y abajo, papel en el centro (se adapta a la altura del texto) */
.has-tarjeta-partes .inv-card{padding:0;background:var(--img-tarjeta-arriba) top center/100% auto no-repeat,var(--img-tarjeta-abajo) bottom center/100% auto no-repeat,var(--img-tarjeta-centro,linear-gradient(#fbfcf9,#fbfcf9)) top center/100% auto repeat-y}
.has-tarjeta-partes .inv-in{border-color:transparent;padding:40% 30px 44%}
.has-tarjeta-partes .inv-in::before{display:none}
.has-tarjeta-partes .mono{box-shadow:none;background:rgba(255,255,255,.55)}

@media (prefers-reduced-motion: reduce){
  .scene,.envelope,.env-parts,.flap,.wax,.mini-card,.invite,.inv-card{transition:none!important;animation:none!important}
}
`;

/* ---------------- comportamiento ---------------- */

export const INVITE_JS = `
(function(){
  var sc=document.getElementById('scene'), env=document.getElementById('env'), btn=document.getElementById('openBtn');
  var inv=document.getElementById('invite'), mu=document.getElementById('music'), mb=document.getElementById('musicBtn');
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  mb.addEventListener('click',function(){
    if(mu.paused){ mu.play().catch(function(){}); mb.textContent='🔊'; }
    else { mu.pause(); mb.textContent='🔇'; }
  });
  function startMusic(){ mb.hidden=false; mu.play().catch(function(){ mb.textContent='🔇'; }); }

  function reveal(){
    window.scrollTo(0,0);
    inv.classList.add('show');
    if(sc){ sc.classList.add('done'); setTimeout(function(){ sc.remove(); document.body.classList.remove('locked'); },950); }
  }

  // Confeti festivo: explosión desde la tarjeta + dos cañones desde las esquinas de abajo.
  // Cada papelito tiene física sencilla (impulso, gravedad, rozamiento y balanceo) y gira en 3D.
  var CONFETTI_COLORS=['#ffffff','#bfe8c4','#8fd6a0','#f9c5d1','#ff9fb8','#ffd29a','#f6c453','#d4c2f5','#a9dcf3','#ffb3a7'];
  var SHAPES=['rect','rect','rect','circle','petal','heart','streamer'];
  function piece(layer,x,y,angle,speed,delay){
    var p=document.createElement('i'), shape=SHAPES[Math.floor(Math.random()*SHAPES.length)];
    var color=CONFETTI_COLORS[Math.floor(Math.random()*CONFETTI_COLORS.length)];
    p.className='cf cf-'+shape;
    if(shape==='heart'){ p.textContent='♥'; p.style.color=color; } else { p.style.background=color; }
    p.style.left=x+'px'; p.style.top=y+'px';
    var size=0.75+Math.random()*0.6; p.style.fontSize=(12*size)+'px';
    layer.appendChild(p);
    var vx=Math.cos(angle)*speed, vy=Math.sin(angle)*speed, g=650+Math.random()*250, drag=2.6+Math.random()*1.2;
    var sway=20+Math.random()*40, swayF=2+Math.random()*3, spin=(Math.random()*2-1)*900, flip=360+Math.random()*900;
    var dur=4+Math.random()*2.5, frames=[], n=36;
    for(var k=0;k<=n;k++){
      var t=dur*k/n, e=(1-Math.exp(-drag*t))/drag;
      var px=vx*e+Math.sin(t*swayF)*sway*Math.min(1,t);
      var py=vy*e+g*(t-e)/drag;
      frames.push({transform:'translate('+px.toFixed(1)+'px,'+py.toFixed(1)+'px) rotate('+(spin*t).toFixed(0)+'deg) rotate3d(1,.3,0,'+(flip*t).toFixed(0)+'deg)',opacity:k>n*0.8?(1-(k-n*0.8)/(n*0.2)):1});
    }
    var a=p.animate(frames,{duration:dur*1000,delay:(delay||0)+Math.random()*120,easing:'linear',fill:'both'});
    a.onfinish=function(){ p.remove(); };
  }
  function confetti(){
    if(!document.body.animate) return;
    var layer=document.createElement('div'); layer.className='confetti';
    document.body.appendChild(layer);
    var W=window.innerWidth, H=window.innerHeight, cx=W/2, cy=H*0.45, big=Math.min(1.4,Math.max(0.8,W/700)), i;
    for(i=0;i<80;i++){ var a=Math.random()*Math.PI*2; piece(layer,cx,cy,a,(600+Math.random()*900)*big); }
    setTimeout(function(){
      var up=Math.max(1,H/700);
      for(i=0;i<50;i++){ piece(layer,0,H,-Math.PI/2+0.2+Math.random()*0.5,(1500+Math.random()*1100)*up); }
      for(i=0;i<50;i++){ piece(layer,W,H,-Math.PI/2-0.2-Math.random()*0.5,(1500+Math.random()*1100)*up); }
    },220);
    // Lluvia suave desde arriba mientras aparece la invitación.
    for(i=0;i<60;i++){ piece(layer,Math.random()*W,-20,Math.PI/2,40+Math.random()*80,1100+Math.random()*1600); }
    setTimeout(function(){ layer.remove(); },10000);
  }

  // Con imagen de sobre: toma el color del papel (bordes de la imagen) para la parte de atrás.
  var th=document.querySelector('.theme[data-sobre]');
  if(th){
    var im=new Image();
    im.onload=function(){
      try{
        var n=24, c=document.createElement('canvas'); c.width=c.height=n;
        var x=c.getContext('2d'); x.drawImage(im,0,0,n,n);
        var px=x.getImageData(0,0,n,n).data, r=0,g=0,b=0,k=0;
        for(var yy=0;yy<n;yy++) for(var xx=0;xx<n;xx++){
          if(yy>1&&yy<n-2&&xx>1&&xx<n-2) continue;
          var i=(yy*n+xx)*4; r+=px[i]; g+=px[i+1]; b+=px[i+2]; k++;
        }
        th.style.setProperty('--env-tone','rgb('+Math.round(r/k)+','+Math.round(g/k)+','+Math.round(b/k)+')');
      }catch(e){}
    };
    im.src=th.getAttribute('data-sobre');
  }

  var started=false;
  function open(){
    if(started) return; started=true;
    startMusic();
    if(reduce){ reveal(); return; }
    sc.classList.add('opening');
    if(document.querySelector('.theme.has-sobre-back:not(.has-sobre)')){
      // El sobre ya se ve por detrás: sin giro.
      sc.classList.add('s-back');
      setTimeout(function(){ sc.classList.add('s-seal'); },250);
      setTimeout(function(){ sc.classList.add('s-flap'); },600);
      setTimeout(function(){ sc.classList.add('s-pull'); },1400);
      setTimeout(function(){ sc.classList.add('s-present'); confetti(); },2400);
      setTimeout(reveal,3850);
      return;
    }
    env.style.transition='transform .42s cubic-bezier(.55,0,1,.45)';
    env.style.transform='rotateY(90deg)';
    setTimeout(function(){
      sc.classList.add('s-back');
      env.style.transition='none';
      env.style.transform='rotateY(-90deg)';
      void env.offsetWidth;
      env.style.transition='transform .55s cubic-bezier(0,.55,.45,1)';
      env.style.transform='rotateY(0deg)';
    },420);
    setTimeout(function(){ sc.classList.add('s-seal'); },1100);
    setTimeout(function(){ sc.classList.add('s-flap'); },1450);
    setTimeout(function(){ sc.classList.add('s-pull'); },2250);
    setTimeout(function(){ sc.classList.add('s-present'); confetti(); },3250);
    setTimeout(reveal,4700);
  }

  if(sc){
    document.body.classList.add('locked');
    btn.addEventListener('click',open);
    env.addEventListener('click',open);
    env.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); open(); } });
  } else {
    inv.classList.add('show');
    mb.hidden=false; mb.textContent='🔇';
    var g=document.getElementById('gracias');
    if(g) setTimeout(function(){ g.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'}); },400);
  }

  var cc=document.getElementById('countdownCard'), t=cc&&cc.getAttribute('data-target');
  if(t){
    var end=new Date(t).getTime(), timer;
    var pad=function(n){ return String(n).padStart(2,'0'); };
    var tick=function(){
      var d=end-Date.now();
      if(isNaN(end)){ cc.hidden=true; clearInterval(timer); return; }
      if(d<=0){ document.getElementById('countdown').innerHTML='<p class="when">¡Hoy es el gran día!</p>'; clearInterval(timer); return; }
      document.getElementById('cd_d').textContent=pad(Math.floor(d/864e5));
      document.getElementById('cd_h').textContent=pad(Math.floor(d%864e5/36e5));
      document.getElementById('cd_m').textContent=pad(Math.floor(d%36e5/6e4));
      document.getElementById('cd_s').textContent=pad(Math.floor(d%6e4/1e3));
    };
    timer=setInterval(tick,1000); tick();
  }
})();
`;
