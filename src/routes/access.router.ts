import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { HonoEnv } from '../types';
import { requireAdmin } from '../middlewares/auth';
import { codeTools, retention } from '../services/access';
const admin = new Hono<HonoEnv>();
admin.use('*', requireAdmin);
type StoredCode = { code_id: string; digest: string; suffix: string; encrypted_code: string | null };
// 계정마다 마지막으로 확인한 방문 ID를 보관한다. 동일 시각에 들어온 방문도 각각 센다.
admin.get('/unread', async (c) => {
	const row = await c.env.DB.prepare(
		`SELECT COUNT(*) AS count FROM visits
 WHERE id>(SELECT last_visit_id FROM users WHERE username=?) AND visited>=?`,
	)
		.bind(c.var.user!.id, Date.now() - retention)
		.first<{ count: number }>();
	return c.json({ count: row?.count ?? 0 });
});

// 브라우저가 실제로 표시한 ID까지만 확인한다. 늦게 도착한 요청이 읽음 위치를 되돌리지 않는다.
admin.post('/read', async (c) => {
	const { through } = await c.req.json<{ through: number }>();
	if (!Number.isSafeInteger(through) || through < 1) throw new HTTPException(400, { message: 'Invalid visit' });
	await c.env.DB.prepare(
		`UPDATE users SET last_visit_id=MAX(last_visit_id,?)
 WHERE username=? AND EXISTS(SELECT 1 FROM visits WHERE id=?)`,
	)
		.bind(through, c.var.user!.id, through)
		.run();
	return c.json({ ok: true });
});

// 페이지를 넘어 이동할 수 있도록 전체 ID 배열을 한 문장으로 저장한다.
// 동시에 항목이 추가·삭제됐으면 일부 순서만 반영하지 않고 새 목록을 요청한다.
admin.put('/order', async (c) => {
	const { ids } = await c.req.json<{ ids: string[] }>();
	if (!Array.isArray(ids) || !ids.length || ids.some((id) => typeof id !== 'string') || new Set(ids).size !== ids.length) throw new HTTPException(400, { message: 'Invalid order' });
	const result = await c.env.DB.prepare(
		`WITH ranked AS (SELECT value AS id,key AS position FROM json_each(?))
 UPDATE portfolios SET display_order=(SELECT position FROM ranked WHERE ranked.id=portfolios.id)
 WHERE (SELECT COUNT(*) FROM portfolios)=(SELECT COUNT(*) FROM ranked)
 AND NOT EXISTS(SELECT id FROM portfolios EXCEPT SELECT id FROM ranked)`,
	)
		.bind(JSON.stringify(ids))
		.run();
	if (result.meta.changes !== ids.length) throw new HTTPException(409, { message: 'Refresh portfolio list' });
	return c.json({ ok: true });
});

// 관리자 목록과 해제 내역은 각각 필요한 한 페이지만 내려보낸다.
const pageSize = 10;
admin.get('/', async (c) => {
	const db = c.env.DB;
	const tab = c.req.query('tab') ?? 'codes';
	const requested = Number(c.req.query('page') ?? 1);
	await db
		.prepare('DELETE FROM visits WHERE visited < ?')
		.bind(Date.now() - retention)
		.run();
	const stats = await db
		.prepare(
			`SELECT
 COUNT(*)-COUNT(revoked) AS active,COUNT(revoked) AS archived,
 (SELECT COUNT(*) FROM visits) AS total FROM access_codes`,
		)
		.first<{ active: number; archived: number; total: number }>();
	if (!stats) throw new HTTPException(500);
	const count = tab === 'visits' ? stats.total : tab === 'archived' ? stats.archived : stats.active;
	const pages = Math.max(1, Math.ceil(count / pageSize));
	const page = Number.isSafeInteger(requested) ? Math.min(pages, Math.max(1, requested)) : 1;
	const meta = { ...stats, page, pages };
	if (tab === 'summary') return c.json({ ...meta, codes: [], visits: [] });
	const tools = await codeTools(c.env.VISIT_CODE_KEY);
	// 기존 해시 전용 기록, 이전 자동 발급 코드, 암호화된 수동 입력 코드를 구분한다.
	async function reveal({ code_id, digest, suffix, encrypted_code, ...row }: StoredCode) {
		if (!digest.startsWith('v2:')) return { ...row, code: '•••• ' + suffix };
		const code = encrypted_code ? await tools.open(code_id, encrypted_code) : await tools.display(code_id);
		if ((await tools.digest(code)) !== digest) throw new HTTPException(503, { message: 'Code key mismatch' });
		return { ...row, code };
	}
	const offset = (page - 1) * pageSize;
	if (tab === 'visits') {
		const visits = await db
			.prepare(
				`SELECT v.id,v.visited,v.ip,c.label,v.code_id,c.digest,c.suffix,c.encrypted_code
 FROM visits v JOIN access_codes c ON c.id=v.code_id ORDER BY v.visited DESC,v.id DESC LIMIT ? OFFSET ?`,
			)
			.bind(pageSize, offset)
			.all<StoredCode>();
		return c.json({ ...meta, codes: [], visits: await Promise.all(visits.results.map(reveal)) });
	}
	const archived = tab === 'archived';
	const codes = await db
		.prepare(
			`SELECT c.id,c.id AS code_id,c.label,c.suffix,c.digest,c.encrypted_code,c.created,c.revoked,
 (SELECT COUNT(*) FROM visits v WHERE v.code_id=c.id) AS hits
 FROM access_codes c WHERE c.revoked IS ${archived ? 'NOT NULL' : 'NULL'}
 ORDER BY ${archived ? 'c.revoked' : 'c.created'} DESC,c.id DESC LIMIT ? OFFSET ?`,
		)
		.bind(pageSize, offset)
		.all<StoredCode>();
	return c.json({ ...meta, codes: await Promise.all(codes.results.map(reveal)), visits: [] });
});
// 미리보기는 번호만 제시한다. 발급 시점에 DB의 고유 제약 조건으로 중복을 다시 확인한다.
admin.post('/codes/preview', async (c) => {
	const tools = await codeTools(c.env.VISIT_CODE_KEY);
	for (let i = 0; i < 12; i++) {
		const id = crypto.randomUUID();
		const code = await tools.display(id);
		const exists = await c.env.DB.prepare('SELECT 1 FROM access_codes WHERE digest=?')
			.bind(await tools.digest(code))
			.first();
		if (!exists) return c.json({ id, code });
	}
	throw new HTTPException(503, { message: 'Try again' });
});
admin.post('/codes', async (c) => {
	const { label, preview, code: manual } = await c.req.json<{ label: string; code?: string; preview?: { id: string; code: string } }>();
	if (manual !== undefined && (typeof manual !== 'string' || !/^\d{6}$/.test(manual) || preview)) throw new HTTPException(400, { message: 'Invalid code' });
	if (preview && (typeof preview.id !== 'string' || !/^[0-9a-f-]{36}$/.test(preview.id))) throw new HTTPException(400, { message: 'Invalid preview' });
	if (typeof label !== 'string' || !label.trim() || label.trim().length > 60) throw new HTTPException(400, { message: 'Invalid label' });
	const tools = await codeTools(c.env.VISIT_CODE_KEY);
	for (let i = 0; i < 12; i++) {
		const id = preview?.id ?? crypto.randomUUID();
		const code = manual ?? (await tools.display(id));
		if (preview && preview.code !== code) throw new HTTPException(400, { message: 'Invalid preview' });
		const result = await c.env.DB.prepare('INSERT INTO access_codes(id,label,digest,suffix,created,encrypted_code) VALUES (?,?,?,?,?,?) ON CONFLICT(digest) DO NOTHING')
			.bind(id, label.trim(), await tools.digest(code), code.slice(-4), Date.now(), manual ? await tools.seal(id, code) : null)
			.run();
		if (result.meta.changes) return c.json({ code }, 201);
		if (preview || manual) throw new HTTPException(409, { message: 'Code already issued' });
	}
	throw new HTTPException(503, { message: 'Try again' });
});
admin.delete('/codes/:id', async (c) => {
	await c.env.DB.prepare('UPDATE access_codes SET revoked=? WHERE id=? AND revoked IS NULL').bind(Date.now(), c.req.param('id')).run();
	return c.json({ ok: true });
});
admin.delete('/visits', async (c) => {
	await c.env.DB.prepare('DELETE FROM visits').run();
	return c.json({ ok: true });
});
export default admin;
