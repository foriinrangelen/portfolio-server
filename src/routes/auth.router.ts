import { cors } from 'hono/cors';
import { Hono } from 'hono';
import { container } from 'tsyringe';
import { AuthController } from '../controllers/auth.controller';
import { hashPassword } from '../utils/password';
import { Context } from 'hono/jsx';

export default function authRouter() {
	const ctrl = container.resolve(AuthController);

	const r = new Hono();

	/**
	 * POST /auth/login
	 * Access Token(바디) + Refresh Token(HttpOnly 쿠키) 발급
	 */
	r.post('/login', ctrl.login);

	/**
	 * POST /auth/refresh
	 * HttpOnly 쿠키의 Refresh Token으로 새 Access Token 발급
	 * 클라이언트가 401 수신 시 자동 호출
	 */
	r.post('/refresh', ctrl.refresh);

	/**
	 * POST /auth/logout
	 * Refresh Token 쿠키 만료 처리 (Max-Age=0)
	 */
	r.post('/logout', ctrl.logout);

	return r;
}
