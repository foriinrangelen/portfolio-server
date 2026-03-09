/**
 * auth.dto.ts
 * 인증(Authentication) 관련 요청/응답 DTO 정의
 *
 * Access Token (메모리) + Refresh Token (HttpOnly 쿠키) 전략에 맞춰 정의합니다.
 */

/**
 * POST /auth/login 요청 바디
 */
export type LoginRequestDto = {
	/** 사용자 이름 */
	username: string;
	/** 비밀번호 */
	password: string;
};

/**
 * POST /auth/login 응답 바디
 *
 * - accessToken : 클라이언트 메모리에 저장. Authorization: Bearer 헤더로 사용 (15분 유효)
 * - role        : UI 권한 분기용 ("admin" | "guest")
 *
 * Refresh Token은 응답 바디가 아닌 Set-Cookie(HttpOnly)로 전달됩니다.
 */
export type LoginResponseDto = {
	/** 단기 JWT 액세스 토큰 (15분) */
	accessToken: string;
	/** 사용자 역할 */
	role: 'admin' | 'guest';
};

/**
 * POST /auth/refresh 응답 바디
 * Refresh Token 쿠키를 이용해 새 Access Token과 역할을 재발급합니다.
 */
export type RefreshResponseDto = {
	/** 새로 발급된 액세스 토큰 */
	accessToken: string;
	/** 사용자 역할 (클라이언트 메모리 복구용) */
	role: 'admin' | 'guest';
};

/**
 * POST /auth/logout 응답 바디
 */
export type LogoutResponseDto = {
	/** 성공 여부 */
	ok: true;
};

/**
 * JWT 페이로드 (Access / Refresh 공용 내부 구조)
 */
export type JwtPayload = {
	/** 사용자 식별자 (username) */
	id: string;
	/** 사용자 역할 */
	role: 'admin' | 'guest';
};

/**
 * users 테이블 행
 */
export type UserRow = {
	/** 사용자 이름 (PK) */
	username: string;
	/** 해시된 비밀번호 */
	password: string;
	/** 역할 */
	role: 'admin' | 'guest';
	/** 생성 일시 */
	created_at: string;
};
