import { Hono } from 'hono';
import { z } from 'zod';
import { HTTPException } from 'hono/http-exception';
import { requireAdmin } from '../middlewares/auth';
import type { HonoEnv } from '../types';

/* ── Zod 스키마 ─────────────────────────────────────────── */

import { projectUrl } from '../utils/projectUrl';

const ProjectUrl = z.string().transform((value, ctx) => {
	const url = projectUrl(value);
	if (url !== null) return url;
	ctx.addIssue({ code: 'custom', message: 'Invalid project URL' });
	return z.NEVER;
});

const TechSchema = z.object({
	name: z.string().min(1),
	version: z.string(),
	icon: z.string().min(1),
});

const SectionSchema = z.object({
	id: z.string().min(1),
	title: z.string(),
	body: z.string(),
	image: z.string().url().optional(),
});

const PortfolioSchema = z.object({
	thumbnail: z
		.string()
		.max(450000)
		.regex(/^(https?:\/\/|data:image\/(jpeg|png|webp);base64,)/)
		.optional(),
	id: z.string().min(1),
	title: z.string().min(1),
	description: z.string(),
	detail: z.string(),
	body: z.string(),
	sections: z.array(SectionSchema).optional(),
	techs: z.array(TechSchema),
	url: ProjectUrl,
	github: ProjectUrl.optional(),
});

function parseBody(raw: unknown) {
	const result = PortfolioSchema.safeParse(raw);
	if (!result.success) {
		throw new HTTPException(400, { message: result.error.issues.map((i) => i.message).join(', ') });
	}
	return result.data;
}

/* ── 라우터 ─────────────────────────────────────────────── */

export default function portfolioRouter() {
	const r = new Hono<HonoEnv>();

	r.get('/:id/thumbnail', async (c) => c.json(await c.var.portfolio.thumbnail(c.req.param('id'))));

	r.get('/', async (c) => c.json(await c.var.portfolio.getAll()));

	// GET /portfolio/:id   — 포트폴리오 상세 조회 (공개)
	r.get('/:id', async (c) => c.json(await c.var.portfolio.getById(c.req.param('id'))));

	// POST /portfolio       — 포트폴리오 생성 (admin 전용)
	r.post('/', requireAdmin, async (c) => c.json(await c.var.portfolio.create(parseBody(await c.req.json())), 201));

	// PUT /portfolio/:id   — 포트폴리오 수정 (admin 전용)
	r.put('/:id', requireAdmin, async (c) => c.json(await c.var.portfolio.update(c.req.param('id'), parseBody(await c.req.json()))));

	// DELETE /portfolio/:id — 포트폴리오 삭제 (admin 전용)
	r.delete('/:id', requireAdmin, async (c) => {
		await c.var.portfolio.remove(c.req.param('id'));
		return c.json({ ok: true });
	});

	return r;
}
