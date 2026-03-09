import { injectable } from 'tsyringe';
import { Context } from 'hono';
import type { HonoEnv, Portfolio, PortfolioRow, SectionRow, TechRow } from '../types';

@injectable()
export class PortfolioRepository {
	async findAll(c: Context<HonoEnv>): Promise<PortfolioRow[]> {
		const result = await c.env.DB.prepare('SELECT * FROM portfolios ORDER BY created_at DESC').all<PortfolioRow>();
		return result.results ?? [];
	}

	async findById(c: Context<HonoEnv>, id: string): Promise<PortfolioRow | null> {
		return c.env.DB.prepare('SELECT * FROM portfolios WHERE id = ?').bind(id).first<PortfolioRow>();
	}

	async exists(c: Context<HonoEnv>, id: string): Promise<boolean> {
		const row = await c.env.DB.prepare('SELECT id FROM portfolios WHERE id = ?').bind(id).first();
		return !!row;
	}

	async insert(c: Context<HonoEnv>, data: Portfolio): Promise<void> {
		await c.env.DB.prepare('INSERT INTO portfolios (id, title, description, detail, body, url, github) VALUES (?, ?, ?, ?, ?, ?, ?)')
			.bind(data.id, data.title, data.description ?? '', data.detail ?? '', data.body ?? '', data.url ?? '', data.github ?? null)
			.run();
	}

	async update(c: Context<HonoEnv>, id: string, data: Portfolio): Promise<void> {
		await c.env.DB.prepare(
			`UPDATE portfolios
       SET title = ?, description = ?, detail = ?, body = ?, url = ?, github = ?, updated_at = datetime('now')
       WHERE id = ?`,
		)
			.bind(data.title, data.description ?? '', data.detail ?? '', data.body ?? '', data.url ?? '', data.github ?? null, id)
			.run();
	}

	async deleteById(c: Context<HonoEnv>, id: string): Promise<void> {
		await c.env.DB.batch([
			c.env.DB.prepare('DELETE FROM portfolio_sections WHERE portfolio_id = ?').bind(id),
			c.env.DB.prepare('DELETE FROM portfolio_techs WHERE portfolio_id = ?').bind(id),
			c.env.DB.prepare('DELETE FROM portfolios WHERE id = ?').bind(id),
		]);
	}

	async findSections(c: Context<HonoEnv>, portfolioId: string): Promise<SectionRow[]> {
		const result = await c.env.DB.prepare('SELECT * FROM portfolio_sections WHERE portfolio_id = ? ORDER BY sort_order')
			.bind(portfolioId)
			.all<SectionRow>();
		return result.results ?? [];
	}

	async findTechs(c: Context<HonoEnv>, portfolioId: string): Promise<TechRow[]> {
		const result = await c.env.DB.prepare('SELECT * FROM portfolio_techs WHERE portfolio_id = ? ORDER BY sort_order')
			.bind(portfolioId)
			.all<TechRow>();
		return result.results ?? [];
	}

	/** getAll() 최적화용 — 모든 포트폴리오의 섹션을 한번에 조회 */
	async findAllSections(c: Context<HonoEnv>): Promise<SectionRow[]> {
		const result = await c.env.DB.prepare('SELECT * FROM portfolio_sections ORDER BY portfolio_id, sort_order').all<SectionRow>();
		return result.results ?? [];
	}

	/** getAll() 최적화용 — 모든 포트폴리오의 기술스택을 한번에 조회 */
	async findAllTechs(c: Context<HonoEnv>): Promise<TechRow[]> {
		const result = await c.env.DB.prepare('SELECT * FROM portfolio_techs ORDER BY portfolio_id, sort_order').all<TechRow>();
		return result.results ?? [];
	}

	async replaceSectionsAndTechs(c: Context<HonoEnv>, portfolioId: string, sections: Portfolio['sections'], techs: Portfolio['techs']): Promise<void> {
		const stmts: ReturnType<D1Database['prepare']>[] = [
			c.env.DB.prepare('DELETE FROM portfolio_sections WHERE portfolio_id = ?').bind(portfolioId),
			c.env.DB.prepare('DELETE FROM portfolio_techs WHERE portfolio_id = ?').bind(portfolioId),
		];

		sections?.forEach((s, i) => {
			stmts.push(c.env.DB.prepare('INSERT INTO portfolio_sections (id, portfolio_id, title, body, image, sort_order) VALUES (?, ?, ?, ?, ?, ?)').bind(s.id, portfolioId, s.title, s.body, s.image ?? null, i));
		});

		techs?.forEach((t, i) => {
			stmts.push(c.env.DB.prepare('INSERT INTO portfolio_techs (portfolio_id, name, version, icon, sort_order) VALUES (?, ?, ?, ?, ?)').bind(portfolioId, t.name, t.version, t.icon, i));
		});

		await c.env.DB.batch(stmts);
	}
}
