import { sign, verify } from 'hono/jwt';

/** Access Token 유효 시간: 15분 — 메모리에 저장, 짧게 유지 */
const ACCESS_TOKEN_EXP_SEC = 60 * 15;

/** Refresh Token 유효 시간: 7일 — HttpOnly 쿠키에 저장 */
const REFRESH_TOKEN_EXP_SEC = 60 * 60 * 24 * 7;

export type JwtPayload = {
	/** 사용자 식별자 (username) */
	id: string;
	/** 사용자 역할 */
	role: string;
	/** 만료 시각 (Unix timestamp) */
	exp: number;
	/** 발급 시각 (Unix timestamp) */
	iat: number;
};

/**
 * Access Token 생성
 * 유효 시간 15분. 클라이언트 메모리(JS 변수)에 저장되어 사용.
 */
export async function createAccessToken(payload: { id: string; role: string }, secret: string): Promise<string> {
	const now = Math.floor(Date.now() / 1000);
	return sign({ ...payload, iat: now, exp: now + ACCESS_TOKEN_EXP_SEC }, secret, 'HS256');
}

/**
 * Refresh Token 생성
 * 유효 시간 7일. 서버가 Set-Cookie(HttpOnly)로 전달, 브라우저가 자동 보관.
 * Access Token 재발급 요청(/auth/refresh) 시에만 사용.
 */
export async function createRefreshToken(payload: { id: string; role: string }, secret: string): Promise<string> {
	const now = Math.floor(Date.now() / 1000);
	return sign({ ...payload, iat: now, exp: now + REFRESH_TOKEN_EXP_SEC }, secret, 'HS256');
}

/**
 * 토큰 검증 (Access / Refresh 공용)
 * 서명 불일치 또는 만료 시 null 반환.
 */
export async function verifyToken(token: string, secret: string): Promise<JwtPayload | null> {
	try {
		return (await verify(token, secret, 'HS256')) as JwtPayload;
	} catch {
		return null;
	}
}
