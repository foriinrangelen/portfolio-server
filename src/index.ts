import adminRouter from './routes/access.router';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { HTTPException } from 'hono/http-exception';
import { depsMiddleware } from './middlewares/deps';
import { authMiddleware } from './middlewares/auth';
import authRouter from './routes/auth.router';
import portfolioRouter from './routes/portfolio.router';
import type { HonoEnv } from './types';

const app = new Hono<HonoEnv>();

/* ── CORS ──────────────────────────────────────────────── */
app.use(
	'*',
	cors({
		// 콜백 함수를 사용해 요청한 origin과 일치할 때 해당 origin을 그대로 반환합니다.
		origin: (origin) => {
			const allowed = ['https://portfolio-client-5b0.pages.dev', 'http://localhost:3001', 'http://localhost:3000'];
			if (allowed.includes(origin)) return origin;
			return 'https://portfolio-client-5b0.pages.dev';
		},
		allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
		allowHeaders: ['Content-Type', 'Authorization'],
		credentials: true,
	}),
);

/* ── 전역 에러 핸들러 ───────────────────────────────────── */
app.onError((err, c) => {
	// HTTPException은 status + message 그대로 반환
	if (err instanceof HTTPException) {
		return c.json({ success: false, data: err.message }, err.status);
	}

	// 예상치 못한 오류는 로그 기록 후 500 반환
	console.error(
		'ERROR:',
		JSON.stringify({
			ts: new Date().toISOString(),
			url: c.req.url,
			method: c.req.method,
			message: err.message,
			stack: err.stack,
		}),
	);

	return c.json({ success: false, data: 'Internal Server Error' }, 500);
});

/* ── 전역 미들웨어 ───────────────────────────────────────── */
// 인증 후 응답이 공유 캐시에 남지 않도록 포트폴리오와 관리자 응답을 캐시하지 않는다.
app.use('*', async (c, next) => {
	c.header('Cache-Control', 'private, no-store');
	await next();
});
// 요청마다 현재 D1 바인딩에 연결한 서비스를 주입한다.
app.use('*', depsMiddleware);
// JWT / 쿠키 토큰을 검증해 c.get('user')에 사용자 정보를 설정
app.use('*', authMiddleware);

/* ── 라우트 ─────────────────────────────────────────────── */
// POST /auth/login  — 로그인
// POST /auth/logout — 로그아웃
app.route('/auth', authRouter());

// GET    /portfolio       — 포트폴리오 목록 조회 (방문자·관리자)
// GET    /portfolio/:id   — 포트폴리오 상세 조회 (방문자·관리자)
// POST   /portfolio       — 포트폴리오 생성 (admin 전용)
// PUT    /portfolio/:id   — 포트폴리오 수정 (admin 전용)
// DELETE /portfolio/:id   — 포트폴리오 삭제 (admin 전용)
// 관리자 전용 라우터에서 코드, 입장 기록, 읽음 위치, 표시 순서를 처리한다.
app.route('/admin', adminRouter);
app.route('/portfolio', portfolioRouter());

export default app;
