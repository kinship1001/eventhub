-- run this in psql against an existing eventdb to add the stripe column
-- without dropping the tickets table
-- \c eventdb
-- \i path/to/this/file

ALTER TABLE tickets ADD COLUMN IF NOT EXISTS stripe_session_id VARCHAR(255);
