import type { UserRow } from '../types';

export function createAuthRepository(db: D1Database) {
	return {
		/** username으로 사용자 조회 (비밀번호 비교는 서비스 레이어에서 처리) */
		findByUsername(username: string): Promise<UserRow | null> {
			return db.prepare('SELECT * FROM users WHERE username = ?').bind(username).first<UserRow>();
		},
	};
}
