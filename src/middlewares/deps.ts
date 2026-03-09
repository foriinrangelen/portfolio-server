import type { Context, Next } from 'hono';
import type { HonoEnv } from '../types';
import { createAuthService } from '../services/auth.service';
import { createPortfolioService } from '../services/portfolio.service';

/**
 * 의존성 주입 미들웨어
 * 요청마다 DB/Env를 바인딩한 서비스를 c.var에 주입합니다.
 */
export async function depsMiddleware(c: Context<HonoEnv>, next: Next) {
	c.set('auth', createAuthService(c.env.DB, c.env));
	c.set('portfolio', createPortfolioService(c.env.DB));
	return next();
}
