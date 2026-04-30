-- run this in psql to add map coordinates to your existing events table
-- \c eventdb
-- \i path/to/this/file  OR just paste it directly

ALTER TABLE events ADD COLUMN IF NOT EXISTS lat DECIMAL(9,6);
ALTER TABLE events ADD COLUMN IF NOT EXISTS lng DECIMAL(9,6);
