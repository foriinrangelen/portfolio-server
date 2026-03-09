import { injectable, inject } from 'tsyringe';
import { Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { PortfolioRepository } from '../repositories/portfolio.repository';
import type { HonoEnv, Portfolio, PortfolioRow, SectionRow, TechRow } from '../types';

@injectable()
export class PortfolioService {
	constructor(@inject(PortfolioRepository) private repo: PortfolioRepository) {}

	/**
	 * 전체 목록 조회 — 3 쿼리로 N개 처리 (portfolios + sections + techs 각 1번씩)
	 * 기존: 1 + 3N 쿼리 → 개선: 3 쿼리
	 */
	async getAll(c: Context<HonoEnv>): Promise<Portfolio[]> {
		const [rows, allSections, allTechs] = await Promise.all([this.repo.findAll(c), this.repo.findAllSections(c), this.repo.findAllTechs(c)]);

		// portfolio_id 기준으로 그룹핑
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

		return rows.map((row) => this.mapToPortfolio(row, sectionsMap.get(row.id) ?? [], techsMap.get(row.id) ?? []));
	}

	/** 단건 조회 — 3 쿼리 병렬 실행 */
	async getById(c: Context<HonoEnv>, id: string): Promise<Portfolio> {
		const [row, sections, techs] = await Promise.all([this.repo.findById(c, id), this.repo.findSections(c, id), this.repo.findTechs(c, id)]);
		if (!row) throw new HTTPException(404, { message: 'Portfolio not found' });
		return this.mapToPortfolio(row, sections, techs);
	}

	async create(c: Context<HonoEnv>, data: Portfolio): Promise<Portfolio> {
		if (await this.repo.exists(c, data.id)) {
			throw new HTTPException(409, { message: 'Portfolio already exists' });
		}
		await this.repo.insert(c, data);
		await this.repo.replaceSectionsAndTechs(c, data.id, data.sections, data.techs);
		return this.getById(c, data.id);
	}

	async update(c: Context<HonoEnv>, id: string, data: Portfolio): Promise<Portfolio> {
		if (!(await this.repo.exists(c, id))) {
			throw new HTTPException(404, { message: 'Portfolio not found' });
		}
		await this.repo.update(c, id, data);
		await this.repo.replaceSectionsAndTechs(c, id, data.sections, data.techs);
		return this.getById(c, id);
	}

	async remove(c: Context<HonoEnv>, id: string): Promise<void> {
		if (!(await this.repo.exists(c, id))) {
			throw new HTTPException(404, { message: 'Portfolio not found' });
		}
		await this.repo.deleteById(c, id);
	}

	/** DB row + 연관 데이터 → Portfolio DTO 매핑 (DB 호출 없는 순수 변환) */
	private mapToPortfolio(row: PortfolioRow, sections: SectionRow[], techs: TechRow[]): Portfolio {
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
}
