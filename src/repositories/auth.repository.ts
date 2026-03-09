import { injectable } from 'tsyringe';
import { Context } from 'hono';
import type { HonoEnv, UserRow } from '../types';

@injectable()
export class AuthRepository {
	/** username으로 사용자 조회 (비밀번호 비교는 서비스 레이어에서 처리) */
	async findByUsername(c: Context<HonoEnv>, username: string): Promise<UserRow | null> {
		return c.env.DB.prepare('SELECT * FROM users WHERE username = ?').bind(username).first<UserRow>();
	}
}
