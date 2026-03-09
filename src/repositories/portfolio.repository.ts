import type { Portfolio, PortfolioRow, SectionRow, TechRow } from '../types';

export function createPortfolioRepository(db: D1Database) {
	return {
		async findAll(): Promise<PortfolioRow[]> {
			const result = await db.prepare('SELECT * FROM portfolios ORDER BY created_at DESC').all<PortfolioRow>();
			return result.results ?? [];
		},

		findById(id: string): Promise<PortfolioRow | null> {
			return db.prepare('SELECT * FROM portfolios WHERE id = ?').bind(id).first<PortfolioRow>();
		},

		async exists(id: string): Promise<boolean> {
			const row = await db.prepare('SELECT id FROM portfolios WHERE id = ?').bind(id).first();
			return !!row;
		},

		async insert(data: Portfolio): Promise<void> {
			await db
				.prepare('INSERT INTO portfolios (id, title, description, detail, body, url, github) VALUES (?, ?, ?, ?, ?, ?, ?)')
				.bind(data.id, data.title, data.description ?? '', data.detail ?? '', data.body ?? '', data.url ?? '', data.github ?? null)
				.run();
		},

		async update(id: string, data: Portfolio): Promise<void> {
			await db
				.prepare(
					`UPDATE portfolios
         SET title = ?, description = ?, detail = ?, body = ?, url = ?, github = ?, updated_at = datetime('now')
         WHERE id = ?`,
				)
				.bind(data.title, data.description ?? '', data.detail ?? '', data.body ?? '', data.url ?? '', data.github ?? null, id)
				.run();
		},

		async deleteById(id: string): Promise<void> {
			await db.batch([
				db.prepare('DELETE FROM portfolio_sections WHERE portfolio_id = ?').bind(id),
				db.prepare('DELETE FROM portfolio_techs WHERE portfolio_id = ?').bind(id),
				db.prepare('DELETE FROM portfolios WHERE id = ?').bind(id),
			]);
		},

		async findSections(portfolioId: string): Promise<SectionRow[]> {
			const result = await db
				.prepare('SELECT * FROM portfolio_sections WHERE portfolio_id = ? ORDER BY sort_order')
				.bind(portfolioId)
				.all<SectionRow>();
			return result.results ?? [];
		},

		async findTechs(portfolioId: string): Promise<TechRow[]> {
			const result = await db
				.prepare('SELECT * FROM portfolio_techs WHERE portfolio_id = ? ORDER BY sort_order')
				.bind(portfolioId)
				.all<TechRow>();
			return result.results ?? [];
		},

		/** getAll() 최적화용 — 모든 포트폴리오의 섹션을 한번에 조회 */
		async findAllSections(): Promise<SectionRow[]> {
			const result = await db.prepare('SELECT * FROM portfolio_sections ORDER BY portfolio_id, sort_order').all<SectionRow>();
			return result.results ?? [];
		},

		/** getAll() 최적화용 — 모든 포트폴리오의 기술스택을 한번에 조회 */
		async findAllTechs(): Promise<TechRow[]> {
			const result = await db.prepare('SELECT * FROM portfolio_techs ORDER BY portfolio_id, sort_order').all<TechRow>();
			return result.results ?? [];
		},

		async replaceSectionsAndTechs(portfolioId: string, sections: Portfolio['sections'], techs: Portfolio['techs']): Promise<void> {
			const stmts: ReturnType<D1Database['prepare']>[] = [
				db.prepare('DELETE FROM portfolio_sections WHERE portfolio_id = ?').bind(portfolioId),
				db.prepare('DELETE FROM portfolio_techs WHERE portfolio_id = ?').bind(portfolioId),
			];

			sections?.forEach((s, i) => {
				stmts.push(db.prepare('INSERT INTO portfolio_sections (id, portfolio_id, title, body, image, sort_order) VALUES (?, ?, ?, ?, ?, ?)').bind(s.id, portfolioId, s.title, s.body, s.image ?? null, i));
			});

			techs?.forEach((t, i) => {
				stmts.push(db.prepare('INSERT INTO portfolio_techs (portfolio_id, name, version, icon, sort_order) VALUES (?, ?, ?, ?, ?)').bind(portfolioId, t.name, t.version, t.icon, i));
			});

			await db.batch(stmts);
		},
	};
}
