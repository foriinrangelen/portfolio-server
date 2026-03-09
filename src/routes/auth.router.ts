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

	/**
	 * POST /auth/login
	 * Access Token(바디) + Refresh Token(HttpOnly 쿠키) 발급
	 */
	r.post('/login', async (c) => {
		const { username, password } = await c.req.json<LoginRequestDto>();
		if (!username || !password) throw new HTTPException(400, { message: 'Username and password are required' });

		const { accessToken, refreshToken, role } = await c.var.auth.login(username, password);

		const isSecure = c.req.url.startsWith('https');
		setCookie(c, REFRESH_COOKIE, refreshToken, { ...REFRESH_COOKIE_OPTIONS, secure: isSecure });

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
		setCookie(c, REFRESH_COOKIE, newRefreshToken, { ...REFRESH_COOKIE_OPTIONS, secure: isSecure });

		return c.json<RefreshResponseDto>({ accessToken, role });
	});

	/**
	 * POST /auth/logout
	 * Refresh Token 쿠키 만료 처리 (Max-Age=0)
	 */
	r.post('/logout', (c) => {
		deleteCookie(c, REFRESH_COOKIE, { path: '/auth', sameSite: 'None' });
		return c.json({ ok: true });
	});

	return r;
}
