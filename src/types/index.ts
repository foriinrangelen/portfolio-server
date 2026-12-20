/**
 * types/index.ts
 * 백엔드 전체에서 사용하는 타입의 진입점(barrel)
 */

import type { Portfolio } from './portfolio.dto';

/* ── 서비스 인터페이스 ───────────────────────────────────── */

export type AuthService = {
	login(username: string, password: string): Promise<{ accessToken: string; refreshToken: string; role: 'admin' | 'guest' }>;
	refresh(refreshToken: string): Promise<{ accessToken: string; refreshToken: string; role: 'admin' | 'guest' }>;
};

export type PortfolioSummary = Pick<Portfolio, 'id' | 'title' | 'description' | 'techs'> & { hasThumbnail: boolean };

export type PortfolioService = {
	getAll(): Promise<PortfolioSummary[]>;
	thumbnail(id: string): Promise<{ src: string | null }>;
	getById(id: string): Promise<Portfolio>;
	create(data: Portfolio): Promise<Portfolio>;
	update(id: string, data: Portfolio): Promise<Portfolio>;
	remove(id: string): Promise<void>;
};

/* ── Hono Context 변수 타입 ─────────────────────────────── */

/** `c.get() / c.set()` 으로 접근하는 Context 변수 */
export type Variables = {
	/** 인증된 사용자 정보. 미인증 요청이면 null */
	user: { id: string; role: 'admin' | 'guest' } | null;
	/** 인증 서비스 (depsMiddleware가 주입) */
	auth: AuthService;
	/** 포트폴리오 서비스 (depsMiddleware가 주입) */
	portfolio: PortfolioService;
};

/**
 * Hono 앱 전체에 적용되는 제네릭 환경 타입
 * - Bindings : Cloudflare Workers 환경 변수 (c.env.*)
 * - Variables : Context 변수 (c.get/c.set)
 *
 * @example
 * const app = new Hono<HonoEnv>();
 * app.get('/', (c) => {
 *   const db   = c.env.DB;         // D1Database
 *   const user = c.get('user');    // { id, role } | null
 * });
 */
export type HonoEnv = {
	Bindings: Env;
	Variables: Variables;
};

/* ── DTO re-export ──────────────────────────────────────── */

export type { Tech, TechRow, Section, SectionRow, Portfolio, PortfolioRow } from './portfolio.dto';

export type { LoginRequestDto, LoginResponseDto, RefreshResponseDto, LogoutResponseDto, JwtPayload, UserRow } from './auth.dto';
