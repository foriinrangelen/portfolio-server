-- Apply once to a database created with the original schema.
ALTER TABLE portfolios ADD COLUMN thumbnail TEXT;
CREATE TABLE access_codes (
 id TEXT PRIMARY KEY, label TEXT NOT NULL, digest TEXT NOT NULL UNIQUE,
 suffix TEXT NOT NULL, created INTEGER NOT NULL, revoked INTEGER
);
CREATE TABLE visits (
 id INTEGER PRIMARY KEY AUTOINCREMENT, code_id TEXT NOT NULL REFERENCES access_codes(id),
 ip TEXT NOT NULL, visited INTEGER NOT NULL
);
CREATE INDEX visits_date ON visits(visited DESC);
CREATE INDEX visits_code ON visits(code_id,visited DESC);
