#!/usr/bin/env node
/**
 * Genera el SQL de invitaciones a partir de una lista de invitados.
 *
 * Uso:
 *   1. Edita la lista GUESTS de abajo.
 *   2. node scripts/generar-invitaciones.mjs > invitaciones.sql
 *   3. wrangler d1 execute boda --remote --file=./invitaciones.sql
 *   4. node scripts/generar-invitaciones.mjs --links
 *      imprime los enlaces listos para enviar por WhatsApp/email.
 */

import { randomBytes } from "node:crypto";

// --- Edita aquí tu lista -------------------------------------------------
const BASE_URL = "https://boda.clproyect.com";

const GUESTS = [
  { display_name: "Familia Pérez", greeting: "Ana y Luis", seats: 2, contact: "" },
  { display_name: "María Gómez", greeting: "María", seats: 1, contact: "" },
  { display_name: "Familia Rodríguez", greeting: "Carmen y José", seats: 4, contact: "" },
];
// ------------------------------------------------------------------------

const token = () => randomBytes(16).toString("hex");
const q = (v) => `'${String(v).replace(/'/g, "''")}'`;

if (process.argv.includes("--links")) {
  for (const g of GUESTS) {
    // Nota: los tokens ya insertados están en la base de datos; este modo
    // sirve para previsualizar el formato del enlace.
    console.log(`${g.display_name.padEnd(24)} ${BASE_URL}/i/<token-de-la-fila>`);
  }
  console.log("\nLos enlaces reales se copian desde el panel /admin.");
} else {
  console.log("-- Invitaciones generadas");
  for (const g of GUESTS) {
    const t = token();
    console.log(
      `INSERT INTO guests (token, display_name, greeting, seats, contact) VALUES (` +
        `${q(t)}, ${q(g.display_name)}, ${q(g.greeting || g.display_name)}, ${g.seats || 1}, ${q(g.contact || "")});`
    );
  }
}
