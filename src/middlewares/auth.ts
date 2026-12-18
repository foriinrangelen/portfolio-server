import { requireActive } from '../services/access';
import type { Context, Next } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { verifyToken } from '../utils/jwt';
import type { HonoEnv } from '../types';

function getBearerToken(c: Context<HonoEnv>): string | undefined {
	const h = c.req.header('Authorization');
	return h?.startsWith('Bearer ') ? h.slice(7) : undefined;
}

/**
 * 전역 인증 미들웨어
 * Bearer 헤더의 Access Token을 검증해 c.get('user')에 사용자 정보를 저장합니다.
 * - 토큰 없음 → user: null (공개 엔드포인트 통과)
 * - 토큰 유효 → user: { id, role }
 * - 토큰 만료/위조 → user: null (403은 requireAdmin에서 처리)
 */
export const authMiddleware = async (c: Context<HonoEnv>, next: Next) => {
	const token = getBearerToken(c);

	if (c.req.path.startsWith('/auth/')) return next();
	if (!token) {
		throw new HTTPException(401, { message: 'Sign in required' });
	}

	const payload = await verifyToken(token, c.env.JWT_ACCESS_SECRET);
	if (!payload) throw new HTTPException(401, { message: 'Sign in required' });
	await requireActive(c.env.DB, payload.id, payload.role);
	c.set('user', payload ? { id: payload.id, role: payload.role as 'admin' | 'guest' } : null);

	return next();
};

/**
 * Admin 전용 엔드포인트 가드
 * authMiddleware 이후에 사용. user가 없거나 role이 admin이 아니면 403.
 */
export function requireAdmin(c: Context<HonoEnv>, next: Next) {
	const user = c.get('user');
	if (!user || user.role !== 'admin') throw new HTTPException(403, { message: 'Forbidden' });
	return next();
}
