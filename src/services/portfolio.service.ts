import { HTTPException } from 'hono/http-exception';
import { createPortfolioRepository } from '../repositories/portfolio.repository';
import type { Portfolio, PortfolioRow, SectionRow, TechRow } from '../types';

export function createPortfolioService(db: D1Database) {
	const repo = createPortfolioRepository(db);

	/** DB row + 연관 데이터 → Portfolio DTO 매핑 (DB 호출 없는 순수 변환) */
	function mapToPortfolio(row: PortfolioRow, sections: SectionRow[], techs: TechRow[]): Portfolio {
		return {
			id: row.id,
			title: row.title,
			description: row.description,
			detail: row.detail,
			body: row.body,
			url: row.url,
			...(row.github ? { github: row.github } : {}),
			sections: sections.map((s) => ({
				id: s.id,
				title: s.title,
				body: s.body,
				...(s.image ? { image: s.image } : {}),
			})),
			techs: techs.map((t) => ({
				name: t.name,
				version: t.version,
				icon: t.icon,
			})),
		};
	}

	return {
		/**
		 * 전체 목록 조회 — 3 쿼리로 N개 처리 (portfolios + sections + techs 각 1번씩)
		 * 기존: 1 + 3N 쿼리 → 개선: 3 쿼리
		 */
		async getAll(): Promise<Portfolio[]> {
			const [rows, allSections, allTechs] = await Promise.all([repo.findAll(), repo.findAllSections(), repo.findAllTechs()]);

			const sectionsMap = new Map<string, SectionRow[]>();
			const techsMap = new Map<string, TechRow[]>();

			for (const s of allSections) {
				const arr = sectionsMap.get(s.portfolio_id) ?? [];
				arr.push(s);
				sectionsMap.set(s.portfolio_id, arr);
			}
			for (const t of allTechs) {
				const arr = techsMap.get(t.portfolio_id) ?? [];
				arr.push(t);
				techsMap.set(t.portfolio_id, arr);
			}

			return rows.map((row) => mapToPortfolio(row, sectionsMap.get(row.id) ?? [], techsMap.get(row.id) ?? []));
		},

		/** 단건 조회 — 3 쿼리 병렬 실행 */
		async getById(id: string): Promise<Portfolio> {
			const [row, sections, techs] = await Promise.all([repo.findById(id), repo.findSections(id), repo.findTechs(id)]);
			if (!row) throw new HTTPException(404, { message: 'Portfolio not found' });
			return mapToPortfolio(row, sections, techs);
		},

		async create(data: Portfolio): Promise<Portfolio> {
			if (await repo.exists(data.id)) {
				throw new HTTPException(409, { message: 'Portfolio already exists' });
			}
			await repo.insert(data);
			await repo.replaceSectionsAndTechs(data.id, data.sections, data.techs);
			return this.getById(data.id);
		},

		async update(id: string, data: Portfolio): Promise<Portfolio> {
			if (!(await repo.exists(id))) {
				throw new HTTPException(404, { message: 'Portfolio not found' });
			}
			await repo.update(id, data);
			await repo.replaceSectionsAndTechs(id, data.sections, data.techs);
			return this.getById(id);
		},

		async remove(id: string): Promise<void> {
			if (!(await repo.exists(id))) {
				throw new HTTPException(404, { message: 'Portfolio not found' });
			}
			await repo.deleteById(id);
		},
	};
}
