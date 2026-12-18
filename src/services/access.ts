import { HTTPException } from 'hono/http-exception';
// 방문 코드 전용 키를 사용한다. 기존 발급 내역을 표시하려면 이 키를 보존해야 한다.
export async function codeTools(secret: string) {
	if (!secret) throw new HTTPException(503, { message: 'Missing code key' });
	const encoder = new TextEncoder();
	const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
	const mac = (value: string) => crypto.subtle.sign('HMAC', key, encoder.encode(value));

	// 번호 복원용 키와 조회용 해시의 용도를 분리하고 코드 ID와 암호문을 연결한다.
	const cipher = await crypto.subtle.importKey('raw', await mac('manual-code-encryption:v1'), 'AES-GCM', false, ['encrypt', 'decrypt']);
	return {
		async seal(id: string, code: string) {
			const iv = crypto.getRandomValues(new Uint8Array(12));
			const bytes = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: encoder.encode(id) }, cipher, encoder.encode(code));
			return btoa(String.fromCharCode(...iv, ...new Uint8Array(bytes)));
		},
		async open(id: string, value: string) {
			const bytes = Uint8Array.from(atob(value), (ch) => ch.charCodeAt(0));
			const result = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12), additionalData: encoder.encode(id) }, cipher, bytes.slice(12));
			return new TextDecoder().decode(result);
		},
		async display(id: string) {
			const bytes = await mac('display:' + id);
			return String(new DataView(bytes).getUint32(0) % 1000000).padStart(6, '0');
		},
		async digest(value: string) {
			return 'v2:' + Array.from(new Uint8Array(await mac('lookup:' + value)), (b) => b.toString(16).padStart(2, '0')).join('');
		},
		async limit(db: D1Database, ip: string) {
			const now = Date.now();
			const bucket = await this.digest('limit:' + ip);
			await db.prepare('DELETE FROM visit_limits WHERE expires<=?').bind(now).run();
			const row = await db
				.prepare('INSERT INTO visit_limits(bucket,attempts,expires) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1 RETURNING attempts')
				.bind(bucket, now + 60000)
				.first<{ attempts: number }>();
			if (!row || row.attempts > 10) throw new HTTPException(429, { message: 'Please wait a minute' });
		},
	};
}
// 발급 뒤 해제된 코드나 권한이 변경된 계정은 다음 요청에서 바로 반영한다.
export async function requireActive(db: D1Database, id: string, role: string) {
	const sql = role === 'guest' ? 'SELECT id FROM access_codes WHERE id=? AND revoked IS NULL' : "SELECT id FROM users WHERE username=? AND role='admin'";
	if ((role !== 'admin' && role !== 'guest') || !(await db.prepare(sql).bind(id).first())) throw new HTTPException(401, { message: 'Access expired' });
}
export const retention = 30 * 86400000;
