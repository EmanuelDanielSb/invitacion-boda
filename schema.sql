-- Esquema D1 para el sitio de invitaciones de boda
-- Aplicar con: wrangler d1 execute boda --remote --file=./schema.sql

CREATE TABLE IF NOT EXISTS guests (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  token           TEXT    NOT NULL UNIQUE,          -- enlace secreto /i/<token>
  display_name    TEXT    NOT NULL,                 -- "Familia Pérez"
  greeting        TEXT,                             -- saludo personalizado
  seats           INTEGER NOT NULL DEFAULT 2,       -- plazas asignadas
  contact         TEXT,                             -- email/teléfono (uso interno)
  status          TEXT    NOT NULL DEFAULT 'pending', -- pending | confirmed | declined
  attending_count INTEGER,
  kids_count      INTEGER,                          -- cuántos de los asistentes son niños
  dietary         TEXT,
  message         TEXT,
  responded_at    TEXT,
  revoked         INTEGER NOT NULL DEFAULT 0,       -- 1 = enlace anulado
  created_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_guests_token ON guests(token);
CREATE INDEX IF NOT EXISTS idx_guests_status ON guests(status);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT INTO settings (key, value) VALUES
  ('couple',         'Nuestros nombres'),
  ('date_iso',       '2027-06-12'),
  ('venue',          'Lugar de la ceremonia'),
  ('address',        ''),
  ('deadline',       '2027-05-01'),
  ('note',           ''),
  ('public_landing', '0')
ON CONFLICT(key) DO NOTHING;
