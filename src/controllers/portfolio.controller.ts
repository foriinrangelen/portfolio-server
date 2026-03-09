import { Context } from 'hono';
import { injectable, inject } from 'tsyringe';
import { z } from 'zod';
import { HTTPException } from 'hono/http-exception';
import { PortfolioService } from '../services/portfolio.service';
import type { HonoEnv } from '../types';

/* ── Zod 스키마 ─────────────────────────────────────────── */

const TechSchema = z.object({
	name: z.string().min(1),
	version: z.string(),
	icon: z.string().min(1),
});

const SectionSchema = z.object({
	id: z.string().min(1),
	title: z.string().min(1),
	body: z.string(),
	image: z.string().url().optional(),
});

const PortfolioSchema = z.object({
	id: z.string().min(1),
	title: z.string().min(1),
	description: z.string(),
	detail: z.string(),
	body: z.string(),
	sections: z.array(SectionSchema).optional(),
	techs: z.array(TechSchema),
	url: z.string(),
	github: z.string().url().optional().or(z.literal('')),
});

function parseBody(raw: unknown) {
	const result = PortfolioSchema.safeParse(raw);
	if (!result.success) {
		throw new HTTPException(400, { message: result.error.issues.map((i) => i.message).join(', ') });
	}
	return result.data;
}

/* ── Controller ─────────────────────────────────────────── */

@injectable()
export class PortfolioController {
	constructor(@inject(PortfolioService) private s: PortfolioService) {}

	// GET /portfolio
	getAll = async (c: Context<HonoEnv>) => {
		return c.json(await this.s.getAll(c));
	};

	// GET /portfolio/:id
	getById = async (c: Context<HonoEnv>) => {
		return c.json(await this.s.getById(c, c.req.param('id')));
	};

	// POST /portfolio
	create = async (c: Context<HonoEnv>) => {
		const body = parseBody(await c.req.json());
		return c.json(await this.s.create(c, body), 201);
	};

	// PUT /portfolio/:id
	update = async (c: Context<HonoEnv>) => {
		const body = parseBody(await c.req.json());
		return c.json(await this.s.update(c, c.req.param('id'), body));
	};

	// DELETE /portfolio/:id
	remove = async (c: Context<HonoEnv>) => {
		await this.s.remove(c, c.req.param('id'));
		return c.json({ ok: true });
	};
}
