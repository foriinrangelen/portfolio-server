ALTER TABLE access_codes ADD COLUMN encrypted_code TEXT;
CREATE INDEX IF NOT EXISTS access_codes_status ON access_codes(revoked,created);
