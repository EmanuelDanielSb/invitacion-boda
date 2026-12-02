-- Datos reales del evento: Ema & Estefy · 03.04.2027
-- Aplicar después de schema.sql:
--   npx wrangler d1 execute boda --remote --file=./seed-evento.sql

INSERT INTO settings (key, value) VALUES
  ('couple',         'Ema & Estefy'),
  ('date_iso',       '2027-04-03'),
  ('date_text',      '03 · 04 · 2027'),
  ('ceremony',       '12:30 h · Ceremonia civil — Casa de la Cultura, Parla'),
  ('party',          '14:00 h · Celebración — Restaurante La Bunica, Leganés'),
  ('venue',          'Casa de la Cultura · Restaurante La Bunica'),
  ('address',        'Ceremonia civil 12:30 h — Casa de la Cultura, Parla (CP 28982). Celebración 14:00 h — Restaurante La Bunica, Leganés (CP 28914).'),
  ('deadline',       '2027-03-06'),
  ('note',           ''),
  ('public_landing', '0')
ON CONFLICT(key) DO UPDATE SET value = excluded.value;
