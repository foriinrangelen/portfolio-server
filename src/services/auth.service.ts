import { requireActive } from '../services/access';
import { HTTPException } from 'hono/http-exception';
import { createAuthRepository } from '../repositories/auth.repository';
import { createAccessToken, createRefreshToken, verifyToken } from '../utils/jwt';
import { verifyPassword } from '../utils/password';

export function createAuthService(db: D1Database, env: Env) {
	const repo = createAuthRepository(db);

	return {
		/**
		 * 로그인 처리
		 * username 조회 → PBKDF2 해시 비교 → AT + RT 발급
		 * 동일 에러 메시지로 사용자 열거 공격(user enumeration) 방지
		 */
		async login(username: string, password: string) {
			const user = await repo.findByUsername(username);

			if (!user || user.role !== 'admin' || !(await verifyPassword(password, user.password))) {
				throw new HTTPException(401, { message: 'Invalid credentials' });
			}

			const role = user.role as 'admin' | 'guest';
			const payload = { id: username, role };

			const [accessToken, refreshToken] = await Promise.all([createAccessToken(payload, env.JWT_ACCESS_SECRET), createRefreshToken(payload, env.JWT_REFRESH_SECRET)]);

			return { accessToken, refreshToken, role };
		},

		/**
		 * Access Token 재발급 + Refresh Token Rotation
		 * HttpOnly 쿠키의 Refresh Token을 검증해 새 AT · RT 쌍을 모두 발급합니다.
		 */
		async refresh(refreshToken: string) {
			const payload = await verifyToken(refreshToken, env.JWT_REFRESH_SECRET);
			if (!payload) throw new HTTPException(401, { message: 'Invalid or expired refresh token' });

			await requireActive(db, payload.id, payload.role);
			const userPayload = { id: payload.id, role: payload.role };
			const [accessToken, newRefreshToken] = await Promise.all([createAccessToken(userPayload, env.JWT_ACCESS_SECRET), createRefreshToken(userPayload, env.JWT_REFRESH_SECRET)]);

			return { accessToken, refreshToken: newRefreshToken, role: payload.role as 'admin' | 'guest' };
		},
	};
}
