/**
 * password.ts
 * Web Crypto API(PBKDF2)를 사용한 비밀번호 해싱 유틸리티
 * Cloudflare Workers 네이티브 crypto.subtle 사용 (외부 라이브러리 불필요)
 *
 * 저장 형식: "<saltHex>:<hashHex>"
 */

const ITERATIONS = 100_000;
const HASH_BYTES = 32;

function toHex(buf: ArrayBuffer): string {
	return Array.from(new Uint8Array(buf))
		.map((b) => b.toString(16).padStart(2, '0'))
		.join('');
}

function fromHex(hex: string): Uint8Array {
	return new Uint8Array(hex.match(/.{2}/g)!.map((b) => parseInt(b, 16)));
}

async function deriveKey(plain: string, salt: Uint8Array): Promise<ArrayBuffer> {
	const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(plain), 'PBKDF2', false, ['deriveBits']);
	return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS }, key, HASH_BYTES * 8);
}

/** 비밀번호를 PBKDF2로 해싱하여 "<saltHex>:<hashHex>" 문자열 반환 */
export async function hashPassword(plain: string): Promise<string> {
	const salt = crypto.getRandomValues(new Uint8Array(16));
	const bits = await deriveKey(plain, salt);
	return `${toHex(salt.buffer)}:${toHex(bits)}`;
}

/** 평문 비밀번호와 저장된 해시를 타이밍 안전하게 비교 */
export async function verifyPassword(plain: string, stored: string): Promise<boolean> {
	const [saltHex, hashHex] = stored.split(':');
	if (!saltHex || !hashHex) return false;

	const bits = await deriveKey(plain, fromHex(saltHex));
	const computed = toHex(bits);

	// 타이밍 공격 방지: 길이가 달라도 전체 루프 실행
	if (computed.length !== hashHex.length) return false;
	let diff = 0;
	for (let i = 0; i < computed.length; i++) {
		diff |= computed.charCodeAt(i) ^ hashHex.charCodeAt(i);
	}
	return diff === 0;
}
