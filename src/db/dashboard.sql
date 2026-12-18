-- 기존 목록 순서는 그대로 두고, 적용 이후 입장만 새 알림으로 표시한다.
ALTER TABLE portfolios ADD COLUMN display_order INTEGER;
ALTER TABLE users ADD COLUMN last_visit_id INTEGER NOT NULL DEFAULT 0;
UPDATE users SET last_visit_id=(SELECT COALESCE(MAX(id),0) FROM visits) WHERE role='admin';
