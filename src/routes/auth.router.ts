import { codeTools, retention } from '../services/access';
import { createAccessToken, createRefreshToken } from '../utils/jwt';
import { Hono } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { HTTPException } from 'hono/http-exception';
import type { HonoEnv, LoginRequestDto, LoginResponseDto, RefreshResponseDto } from '../types';

const REFRESH_COOKIE = 'refresh_token';
const REFRESH_COOKIE_OPTIONS = {
	path: '/auth',
	httpOnly: true,
	sameSite: 'None' as const,
	maxAge: 60 * 60 * 24 * 7,
} as const;

export default function authRouter() {
	const r = new Hono<HonoEnv>();

	// 코드로 입장한 경우에만 1건을 기록하며 새로고침과 관리자 로그인은 집계에서 제외한다.
	r.post('/visit', async (c) => {
		const { code } = await c.req.json<{ code: string }>();
		if (typeof code !== 'string' || !/^\d{6}$/.test(code.trim())) throw new HTTPException(401, { message: 'Invalid code' });
		const db = c.env.DB;
		const tools = await codeTools(c.env.VISIT_CODE_KEY);
		await tools.limit(db, c.req.header('CF-Connecting-IP') || 'local');
		const row = await db
			.prepare('SELECT id FROM access_codes WHERE digest=? AND revoked IS NULL')
			.bind(await tools.digest(code.trim()))
			.first<{ id: string }>();
		if (!row) throw new HTTPException(401, { message: 'Invalid code' });
		const payload = { id: row.id, role: 'guest' as const };
		const [accessToken, refresh] = await Promise.all([createAccessToken(payload, c.env.JWT_ACCESS_SECRET), createRefreshToken(payload, c.env.JWT_REFRESH_SECRET)]);
		const now = Date.now();
		await db.batch([db.prepare('DELETE FROM visits WHERE visited < ?').bind(now - retention), db.prepare('INSERT INTO visits(code_id,ip,visited) VALUES(?,?,?)').bind(row.id, c.req.header('CF-Connecting-IP') || '로컬', now)]);
		const secure = c.req.url.startsWith('https');
		setCookie(c, REFRESH_COOKIE, refresh, { ...REFRESH_COOKIE_OPTIONS, secure, sameSite: secure ? 'None' : 'Lax' });
		return c.json({ role: payload.role, accessToken });
	});
	r.post('/login', async (c) => {
		const { username, password } = await c.req.json<LoginRequestDto>();
		if (!username || !password) throw new HTTPException(400, { message: 'Username and password are required' });

		const { accessToken, refreshToken, role } = await c.var.auth.login(username, password);

		const isSecure = c.req.url.startsWith('https');
		setCookie(c, REFRESH_COOKIE, refreshToken, { ...REFRESH_COOKIE_OPTIONS, secure: isSecure, sameSite: isSecure ? 'None' : 'Lax' });

		return c.json<LoginResponseDto>({ accessToken, role });
	});

	/**
	 * POST /auth/refresh
	 * HttpOnly 쿠키의 Refresh Token으로 새 Access Token 발급 (RT Rotation)
	 */
	r.post('/refresh', async (c) => {
		const refreshToken = getCookie(c, REFRESH_COOKIE);
		if (!refreshToken) throw new HTTPException(401, { message: 'No refresh token' });

		const { accessToken, refreshToken: newRefreshToken, role } = await c.var.auth.refresh(refreshToken);

		const isSecure = c.req.url.startsWith('https');
		setCookie(c, REFRESH_COOKIE, newRefreshToken, { ...REFRESH_COOKIE_OPTIONS, secure: isSecure, sameSite: isSecure ? 'None' : 'Lax' });

		return c.json<RefreshResponseDto>({ accessToken, role });
	});

	/**
	 * POST /auth/logout
	 * Refresh Token 쿠키 만료 처리 (Max-Age=0)
	 */
	r.post('/logout', (c) => {
		deleteCookie(c, REFRESH_COOKIE, { path: '/auth', secure: c.req.url.startsWith('https'), sameSite: c.req.url.startsWith('https') ? 'None' : 'Lax' });
		return c.json({ ok: true });
	});

	return r;
}
