import { Context } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { injectable, inject } from 'tsyringe';
import { AuthService } from '../services/auth.service';
import { HTTPException } from 'hono/http-exception';
import type { HonoEnv, LoginRequestDto, LoginResponseDto, RefreshResponseDto } from '../types';

const REFRESH_COOKIE = 'refresh_token';
const REFRESH_COOKIE_OPTIONS = {
	path: '/auth',
	httpOnly: true,
	sameSite: 'None' as const,
	maxAge: 60 * 60 * 24 * 7,
} as const;

@injectable()
export class AuthController {
	constructor(@inject(AuthService) private s: AuthService) {}

	/** POST /auth/login — AT(바디) + RT(HttpOnly 쿠키) 발급 */
	login = async (c: Context<HonoEnv>) => {
		const { username, password } = await c.req.json<LoginRequestDto>();
		if (!username || !password) throw new HTTPException(400, { message: 'Username and password are required' });

		const { accessToken, refreshToken, role } = await this.s.login(c, username, password);

		const isSecure = c.req.url.startsWith('https');
		setCookie(c, REFRESH_COOKIE, refreshToken, { ...REFRESH_COOKIE_OPTIONS, secure: isSecure });

		return c.json<LoginResponseDto>({ accessToken, role });
	};

	/** POST /auth/refresh — RT 검증 후 AT + 새 RT 발급 (RT Rotation) */
	refresh = async (c: Context<HonoEnv>) => {
		const refreshToken = getCookie(c, REFRESH_COOKIE);
		if (!refreshToken) throw new HTTPException(401, { message: 'No refresh token' });

		const { accessToken, refreshToken: newRefreshToken, role } = await this.s.refresh(c, refreshToken);

		const isSecure = c.req.url.startsWith('https');
		setCookie(c, REFRESH_COOKIE, newRefreshToken, { ...REFRESH_COOKIE_OPTIONS, secure: isSecure });

		return c.json<RefreshResponseDto>({ accessToken, role });
	};

	/** POST /auth/logout — RT 쿠키 만료 */
	logout = (c: Context<HonoEnv>) => {
		deleteCookie(c, REFRESH_COOKIE, { path: '/auth', sameSite: 'None' });
		return c.json({ ok: true });
	};
}
