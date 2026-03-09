import { injectable, inject } from 'tsyringe';
import { HTTPException } from 'hono/http-exception';
import { Context } from 'hono';
import { AuthRepository } from '../repositories/auth.repository';
import { createAccessToken, createRefreshToken, verifyToken } from '../utils/jwt';
import { verifyPassword } from '../utils/password';
import type { HonoEnv } from '../types';

@injectable()
export class AuthService {
	constructor(@inject(AuthRepository) private repo: AuthRepository) {}

	/**
	 * 로그인 처리
	 * username 조회 → PBKDF2 해시 비교 → AT + RT 발급
	 * 동일 에러 메시지로 사용자 열거 공격(user enumeration) 방지
	 */
	async login(c: Context<HonoEnv>, username: string, password: string) {
		const user = await this.repo.findByUsername(c, username);

		if (!user || !(await verifyPassword(password, user.password))) {
			throw new HTTPException(401, { message: 'Invalid credentials' });
		}

		const role = user.role;
		const payload = { id: username, role };

		const [accessToken, refreshToken] = await Promise.all([createAccessToken(payload, c.env.JWT_ACCESS_SECRET), createRefreshToken(payload, c.env.JWT_REFRESH_SECRET)]);

		return { accessToken, refreshToken, role };
	}

	/**
	 * Access Token 재발급 + Refresh Token Rotation
	 * HttpOnly 쿠키의 Refresh Token을 검증해 새 AT · RT 쌍을 모두 발급합니다.
	 */
	async refresh(c: Context<HonoEnv>, refreshToken: string) {
		const payload = await verifyToken(refreshToken, c.env.JWT_REFRESH_SECRET);
		if (!payload) throw new HTTPException(401, { message: 'Invalid or expired refresh token' });

		const userPayload = { id: payload.id, role: payload.role };
		const [accessToken, newRefreshToken] = await Promise.all([createAccessToken(userPayload, c.env.JWT_ACCESS_SECRET), createRefreshToken(userPayload, c.env.JWT_REFRESH_SECRET)]);

		return { accessToken, refreshToken: newRefreshToken, role: payload.role as 'admin' | 'guest' };
	}
}
