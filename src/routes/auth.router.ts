import { Hono } from 'hono';
import { container } from 'tsyringe';
import { AuthController } from '../controllers/auth.controller';

export default function authRouter() {
	const ctrl = container.resolve(AuthController);

	const r = new Hono();

	/* auth 관련 API */
	r.post('/login', ctrl.login);

	r.post('/logout', (c) => {
		// 클라이언트 메모리 기반 인증 — 서버는 단순 ok 응답만 반환
		return c.json({ ok: true });
	});

	return r;
}
