import { Hono } from 'hono';
import { container } from 'tsyringe';
import { PortfolioController } from '../controllers/portfolio.controller';
import { requireAdmin } from '../middlewares/auth';

export default function portfolioRouter() {
	const ctrl = container.resolve(PortfolioController);

	const r = new Hono<{ Bindings: Env }>();

	// GET /portfolio       — 포트폴리오 목록 조회 (공개)
	r.get('/', ctrl.getAll);

	// GET /portfolio/:id   — 포트폴리오 상세 조회 (공개)
	r.get('/:id', ctrl.getById);

	// POST /portfolio       — 포트폴리오 생성 (admin 전용)
	r.post('/', requireAdmin, ctrl.create);

	// PUT /portfolio/:id   — 포트폴리오 수정 (admin 전용)
	r.put('/:id', requireAdmin, ctrl.update);

	// DELETE /portfolio/:id — 포트폴리오 삭제 (admin 전용)
	r.delete('/:id', requireAdmin, ctrl.remove);

	return r;
}
