# 포트폴리오 인수인계

## 2026-12-20 변경 사항

아래 6절은 수정 전 재현 기록이다. 새 버전은 편집 중 이탈 확인, 저장 중 잠금, 파일 읽기 대기, 사이트·GitHub 주소 보정과 검증, 소개와 본문 분리, 목록 페이지 및 방문 기록 기반 스크롤 복귀를 적용했다. 기존 detail 전용 본문은 보존한다.

목록 API는 정렬된 전체 요약과 hasThumbnail을 반환한다. 현재 페이지의 이미지는 인증된 GET /portfolio/:id/thumbnail에서 별도로 가져온다. 지정한 썸네일이 없으면 첫 섹션 이미지 원본을 사용한다. 상세 API와 DB 구조는 유지한다.

클라이언트·서버 타입 검사, 클라이언트 빌드, 임시 SQLite에서 목록 순서·기술·상세·이미지 대체 및 URL 처리를 확인했다. 운영 API는 비로그인 401과 운영 Origin 허용을 확인했다. 아래 9절의 배포 기록은 이전 버전이다. 로그인 후 화면 동작은 별도로 확인한다.

2026-12-20 운영 배포 완료. 클라이언트 bd10c2b는 Pages 2076d82e (index-CmpKofNP.js), 서버 7fad8f0은 Worker dfea3f90-b4b3-4f81-9ac1-825d34e99df4 (100%)에 배포했다. 운영 /, /login, 새 JS의 200 응답과 비로그인 목록·썸네일·세션 갱신의 401 및 CORS를 확인했다. JWT 설정 이름 두 개를 확인했다. 방문 코드 키는 확인되지 않아 9절의 최초 설정 절차가 남아 있다. DB 및 키는 변경하지 않았다.


2026-12-18 기준 공개용 운영 인수인계 문서다. 두 저장소에 동일한 문서를 둔다. 첫 실행 전 9절의 확인 사항을 읽는다.

## 1. 작업 재개

빈 상위 폴더에서 다음 명령을 실행하면 이 문서와 같은 경로로 내려받을 수 있다. 이후 명령의 루트는 두 저장소가 있는 상위 폴더다.

~~~powershell
git clone https://github.com/foriinrangelen/portfolio-client.git portfolio-client-main
git clone https://github.com/foriinrangelen/portfolio-server.git portfolio-server-main
Push-Location portfolio-client-main
npm.cmd ci
Pop-Location
Push-Location portfolio-server-main
npm.cmd ci
Pop-Location
~~~

처음 내려받은 PC에는 로컬 계정과 DB, 환경변수가 없다. 2절에서 로컬 설정을 확인한다. 각 저장소에서 따로 git pull --ff-only를 실행한다.

1. 맨 아래 운영 확인 기록을 읽는다. 로컬과 운영의 계정, 방문 코드, 데이터는 서로 다르다. 운영 관리자는 기존 계정을 유지했다.
2. 클라이언트의 [design.md](https://github.com/foriinrangelen/portfolio-client/blob/main/design.md)를 읽고 현재 화면을 확인한다. 사용자는 기존 레이아웃과 포트폴리오 내부 구조를 유지하는 것을 중요하게 여긴다. 한국어 UI를 유지한다.
3. 로컬 서버 두 개를 확인하고 필요한 쪽만 실행한다. 6절의 재현 절차로 먼저 문제가 남아 있는지 본다.
4. 마지막 요청은 인수인계와 재배포다. 아래 리뷰의 버그 수정과 추가 기능은 아직 진행하지 않았다. 다음 개발 우선순위는 편집 데이터 유실 방지, 링크와 본문 오류, 탐색 상태, 목록 성능이다.


## 2. 로컬 실행

PowerShell 두 개를 각각 루트에서 연다. 기존 node_modules가 있으면 먼저 그대로 사용한다. 설치가 필요할 때 각 폴더에서 npm.cmd ci를 실행한다. 두 폴더 모두 package-lock.json과 pnpm-lock.yaml이 있다. 이번 작업은 npm과 로컬 Wrangler CLI를 사용했다. Node v26.13.0, Wrangler 3.114.17에서 확인했다.

서버 터미널

~~~powershell
Set-Location .\portfolio-server-main
npm.cmd run dev
~~~

클라이언트 터미널

~~~powershell
Set-Location .\portfolio-client-main
npm.cmd run dev
~~~

브라우저에서 [로컬 앱](http://localhost:3000/)을 연다. Vite가 /api 접두어를 제거해 127.0.0.1:8787로 전달하고 쿠키 경로를 /api/auth로 바꾼다. 3000 포트가 이미 사용 중이면 새 서버를 띄우기 전에 실행 중인 프로젝트를 확인한다. 서버만 열면 React 화면은 나오지 않는다.

- 서버의 .dev.vars에 JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, VISIT_CODE_KEY가 필요하다. 기존 .wrangler 로컬 D1 상태를 보존한다. 새 환경에서 필요한 테스트 계정은 별도로 준비한다. 키, 비밀번호, 방문 코드, IP를 문서나 배포물에 넣지 않는다.
- 완전히 빈 로컬 D1만 서버 폴더에서 npm.cmd run db:init으로 초기화한다. schema.sql은 최종 구조를 포함한다. 기존 DB의 누락된 열은 CREATE TABLE IF NOT EXISTS로 채워지지 않는다. db:upgrade:local은 access.sql만 실행하므로 최신 DB에 반복 실행하지 않는다.
- VITE_API_URL이 지정되면 기본 URL보다 우선한다. 개발 기본값은 /api, 프로덕션 기본값은 아래 Worker 주소다. 빌드 뒤 값을 바꿔야 하면 클라이언트를 다시 빌드한다.

## 3. 사용자 요구와 현재 동작

| 화면 | 유지할 동작 |
| --- | --- |
| /login | 포트폴리오 배경을 흐리게 처리한 방문 코드 모달. 열쇠·방패·불필요한 제목과 안내문을 다시 넣지 않는다. 관리자 전환 시 아이디와 비밀번호를 받는다. |
| / 및 /?page=2 | 관리자도 기본 진입은 포트폴리오 목록이다. 9개씩 카드, 썸네일, 제목, 소개, 기술 아이콘을 표시한다. 관리자에게 대시보드와 추가하기를 노출한다. |
| /portfolio/프로젝트ID | 왼쪽 화살표와 목록으로. 기본 배경은 투명하고 호버 시 회색과 반경 8px. 원형 사이트·GitHub 버튼은 제목 바로 옆에 둔다. 관리자는 수정과 삭제 가능. |
| /portfolio/add 및 ?edit=프로젝트ID | 제목, 소개, 사이트, GitHub, 썸네일, 기술, Markdown 섹션, 이미지, 미리보기, 미니맵. 섹션은 손잡이 드래그로 정렬하고 저장한다. |
| /admin | 포트폴리오 관리. 10개씩 표시한다. 손잡이 드래그 후 즉시 서버에 저장한다. 드래그 중 이전 페이지 끝·다음 페이지 처음으로 이동 가능. 위아래 버튼은 제거했다. |
| /admin?tab=codes | 숫자 6자리 수동 입력 가능. 자동 생성은 입력값만 채운다. 발급 버튼을 눌러야 저장된다. 공란 발급도 자동 생성된다. 전체 번호 표시, 복사, 해제, 해제 코드 별도 모달을 지원한다. |
| /admin?tab=visits | 방문 코드별 접속 IP와 시간, 페이지 이동. 대시보드 링크와 접속 기록 탭 우측 상단에 빨간 +N 배지를 표시한다. +1은 23px 원형이다. 첫 페이지가 실제로 보일 때 읽음 처리한다. |

로그아웃은 로그인 후 공통 우측 상단에 고정한다. 스크롤 유무에 따른 가로 흔들림, 선택된 기술 테두리와 삭제 아이콘 크기도 기존 수정 사항이다. 기술에 Claude Code와 Codex가 포함된다. Drizzle은 logos:drizzle-orm-icon을 사용한다. logos:drizzle-icon은 다른 제품이다.

## 4. 코드 탐색 지도

클라이언트 기준 경로는 portfolio-client-main/src다. React 19, TypeScript, Vite, TanStack Router 및 Query, Tailwind CSS와 공통 CSS를 사용한다.

| 파일 | 역할과 주의점 |
| --- | --- |
| routes/__root.tsx, routes/login.tsx | 진입 시 세션 복구, 역할별 화면 이동, returnTo, 로그인 전환과 공통 로그아웃. routeTree.gen.ts는 생성 파일이다. |
| lib/api.ts, lib/auth.ts, lib/portfolioStore.ts | API 주소, 메모리 액세스 토큰, 쿠키 기반 새로고침, 요청 재시도, 포트폴리오 요청과 캐시 키. |
| routes/index.tsx, routes/portfolio.$id.tsx | 목록과 상세. PowerShell에서 $id 파일명은 작은따옴표로 감싼다. |
| routes/portfolio.add.tsx | 생성·수정 공용 편집기. 편집 대상 초기화, 파일 읽기, 섹션 이동, 저장 요청, 성공 후 캐시 무효화와 상세 이동이 모여 있다. |
| routes/admin.tsx, components/VisitBadge.tsx | 탭 및 페이지 검색값, 코드 발급·해제, 기록, 읽음 처리. 배지 조회 주기는 10초다. |
| components/PortfolioOrder.tsx, reorderHandle.ts | 전체 배열에서 이동 후 전체 ID 순서 전송. 마우스 기본 드래그, 터치 포인터, 키보드 방향키 지원. |
| components/Pagination.tsx, UI.tsx, ScrollToTop.tsx, LogoutButton.tsx | 페이지 번호, 목록 복귀, 스크롤 및 공통 헤더. 페이지 복원 변경 시 함께 확인한다. |
| components/Thumbnail.tsx, TechIcon.tsx, data/techCatalog.ts | 지정 썸네일 → 첫 섹션 이미지 → 요약 대체 화면 순서. 썸네일은 캔버스 WebP 변환을 사용한다. 섹션 이미지 처리 경로는 별개다. |
| styles.css, ../public/tech/ | 공통 디자인과 모바일 규칙, 로컬 SVG 및 LICENSES.txt. 디자인 변경 시 상세와 편집기 양쪽에서 공통 클래스 영향을 확인한다. |

서버 기준 경로는 portfolio-server-main/src다. Hono, Cloudflare Workers, D1, Zod를 사용한다.

- index.ts에서 CORS와 응답 캐시, 미들웨어, 라우터를 연결한다. 허용 출처는 운영 Pages 기본 주소와 localhost 3000·3001이다. 임의 미리보기 주소는 운영과 다른 출처다.
- routes/auth.router.ts, services/auth.service.ts, middlewares/auth.ts가 인증을 담당한다. POST /auth/visit, /auth/login, /auth/refresh, /auth/logout을 사용한다.
- routes/portfolio.router.ts, services/portfolio.service.ts, repositories/portfolio.repository.ts에 목록·상세·생성·수정·삭제가 있다. 목록은 display_order 오름차순 뒤 생성일 역순이며 순서가 아직 없는 신규 항목이 먼저 온다. 저장 시 하위 섹션과 기술을 같은 D1 배치에서 재구성한다.
- routes/access.router.ts가 GET /admin, GET /admin/unread, POST /admin/read, PUT /admin/order, POST /admin/codes/preview, POST /admin/codes, DELETE /admin/codes/:id를 담당한다. 코드·기록 조회는 서버에서 10개씩 나눈다. 실제 접속 기록 삭제는 테스트에 사용하지 않는다.
- services/access.ts가 코드 조회 및 표시, 암호화, 방문 제한을 담당한다. VISIT_CODE_KEY는 이미 발급한 코드와 연결된다. 배포할 때마다 새로 만들면 기존 코드 조회와 표시가 깨진다.

## 5. 데이터 구조와 운영 변경

운영 D1은 portfolio-db이고 Worker 바인딩 이름은 DB다. 서버 wrangler.jsonc에서 해당 데이터베이스 ID를 확인한다. users는 관리자와 마지막으로 읽은 접속 기록 ID, portfolios는 프로젝트와 썸네일·정렬값, portfolio_sections와 portfolio_techs는 프로젝트별 하위 자료를 저장한다. access_codes는 코드 이름·조회용 값·암호문·발급과 해제 시각, visits는 코드별 입장 기록, visit_limits는 일시적인 요청 제한 상태를 저장한다.

2026-12-18 운영 반영 전에는 users, portfolios, portfolio_sections, portfolio_techs만 존재했다. 원격 스키마를 확인하고 다음 네 파일을 순서대로 합쳐 한 번만 실행했다.

1. src/db/access.sql이 thumbnail, access_codes, visits와 인덱스를 추가했다.
2. src/db/manual-codes.sql이 encrypted_code와 인덱스를 추가했다.
3. src/db/visit-limits.sql이 visit_limits를 추가했다.
4. src/db/dashboard.sql이 display_order와 last_visit_id를 추가하고 기존 관리자의 읽음 기준을 초기화했다.

**운영에서 위 네 파일을 다시 실행하지 않는다.** ALTER TABLE이 포함돼 있다. 로컬 계정, 프로젝트, 테스트 코드와 시크릿은 운영으로 옮기지 않았다.

DB 복구 정보는 공개 저장소에 보관하지 않는다. 일반 프런트·서버 롤백에서 DB를 과거로 되돌릴 필요는 없다. 복구 시점 이후 작성한 자료에 영향이 있으므로 데이터 복원은 별도의 백업과 사용자 확인 후 판단한다.

## 6. 재현한 문제와 완료 기준

이전 리뷰와 같은 로컬 임시 데이터에서 재현했다. 아직 수정되지 않았다.

| 우선순위 | 재현 절차와 현재 결과 | 다음 변경 및 검증 기준 |
| --- | --- | --- |
| 높음 | 추가하기에서 제목·본문 입력 후 목록으로 이동하고 다시 들어가면 둘 다 비어 있다. | portfolio.add.tsx에서 변경 상태를 관리하고 이동·새로고침 시 경고한다. 임시 저장 도입 시 새 글과 수정 ID를 분리하고 저장 성공 후 해당 초안만 지운다. |
| 높음 | 저장 응답을 1.3초 늦춘 뒤 저장 직후 제목과 본문을 수정하면 처음 전송한 내용만 남고 상세로 넘어간다. | 저장 중 폼·파일·섹션 이동을 함께 잠그거나 요청 이후 변경을 감지한다. 실패하면 입력을 유지하고 재시도할 수 있어야 한다. |
| 높음 | 사이트 URL에 example.com을 넣고 저장하면 상세 링크가 /portfolio/example.com으로 해석된다. | 편집기와 서버의 URL 처리 기준을 맞춘다. 정상 도메인에는 https를 보완하고 빈 값은 허용한다. 잘못된 주소에는 해당 필드 오류를 보여 준다. 기존 자료도 확인한다. |
| 중간 | 제목과 한 줄 소개만 입력하고 저장하면 소개가 본문에도 나오고 다시 수정할 때 본문에 들어간다. | 저장 시 detail에 소개를 넣고 상세·수정에서 body 또는 detail로 대체하는 경로를 확인한다. 기존 detail 전용 글을 보존하고 본문이 없는 신규 글은 빈 카드도 숨긴다. |
| 중간 | 목록 2페이지에서 상세로 들어가 목록으로를 누르면 1페이지가 된다. 새로고침 자체는 2페이지를 유지한다. | index.tsx의 상세 링크, 상세 검색값, BackToList와 ScrollToTop을 함께 본다. 출발 페이지와 스크롤을 복원하고 직접 진입 시 첫 페이지로 이동한다. |
| 중간 | 섹션에 PNG 42,016바이트를 넣고 저장한 뒤 목록 응답에서 data:image와 전체 본문을 확인했다. 현재 목록은 모든 글을 받은 뒤 9개씩 자른다. | 목록 전용 DTO와 경량 썸네일을 도입한다. 첫 이미지 대체 규칙, 기술 요약, 관리자 정렬의 전체 ID 배열, 목록·상세 캐시 계약을 함께 테스트한다. |

추가 제안은 사용자 선택 후 진행한다. 이미지 압축과 R2 분리, 프로젝트 검색과 기술 필터, 대표 프로젝트, 상세 이미지 확대와 목차, 섹션 복제와 실행 취소, 방문 통계·코드 만료 설정, 편집기와 CSS 분리가 후보였다. 아직 구현된 기능으로 간주하지 않는다.

## 7. 회귀 테스트

테스트는 운영과 분리한 로컬 D1 또는 Miniflare에서 한다. 기존 검증은 Playwright Core와 Chrome, 임시 Miniflare D1, 서버 Hono 앱을 사용했다. 빈 DB에 schema.sql을 적용하고 관리자를 하나, 방문 코드를 하나, 프로젝트 12개를 준비하면 페이지 경계를 확인할 수 있다. 테스트는 재현 절차 중심이며 저장소에 전체 브라우저 테스트가 자동화돼 있지는 않다.

- 방문 코드 입장 → 2페이지 → 새로고침 → 상세 → 목록 복귀를 확인한다. 마지막 복귀 문제는 6절에 기록했다.
- 관리자 입장 직후 목록이 기본인지 확인한다. 방문 이후 양쪽 빨간 배지 표시와 접속 기록 1페이지 열람 후 사라지는 동작을 확인한다.
- 코드 이름을 입력 후 자동 생성해도 다른 값이 유지되고 발급 전에는 목록에 추가되지 않아야 한다. 직접 입력, 발급, 해제, 해제 모달, Esc 닫기, 페이지 이동을 검사한다.
- 관리자 목록에서 첫 두 항목을 바꾸고 새로고침한다. 10번째 경계를 넘겨 옮기고 터치 정렬도 확인한다. 편집기에서는 섹션을 바꾼 뒤 저장하고 상세와 재진입 순서를 확인한다.
- 320·375·768·1024·1280·1440px에서 긴 제목, 헤더 버튼, 모달, 가로 스크롤을 검사한다. 최근 확인한 화면은 편집기·상세·목록·방문 코드·해제 모달이다.
- 빌드와 타입 검사는 아래 명령으로 수행한다. 운영에서 관리자 로그인과 방문 입장은 로컬 테스트 통과 여부와 따로 판단한다.

## 8. 재배포 절차

루트에서 PowerShell로 실행한다. Wrangler 로그인에 여러 계정이 있으므로 이번 배포 계정을 명시한다. 계정 ID는 인증 토큰이 아니다. 운영 D1 SQL 실행과 키 생성은 통상 재배포 단계에 포함하지 않는다.

~~~powershell
$root = (Get-Location).Path
# 로그인한 배포 계정 ID를 직접 입력한다.
$env:CLOUDFLARE_ACCOUNT_ID = Read-Host "Cloudflare account ID"
$w = Join-Path $root 'portfolio-server-main\node_modules\.bin\wrangler.cmd'
Set-Location "$root\portfolio-client-main"
node node_modules/typescript/bin/tsc --noEmit
if ($LASTEXITCODE) { throw '클라이언트 타입 검사 실패' }
npm.cmd run build
if ($LASTEXITCODE) { throw '클라이언트 빌드 실패' }
Set-Location "$root\portfolio-server-main"
node node_modules/typescript/bin/tsc --noEmit
if ($LASTEXITCODE) { throw '서버 타입 검사 실패' }
& $w pages project list
& $w deployments list
& $w secret list
~~~

이 단계에서 대상과 배포 이력을 확인한다. 기존 바인딩의 이름과 종류를 확인하되 값은 출력하지 않는다. 기존 변수를 보존하기 위해 --keep-vars가 필요하다. 서버 package.json의 기본 deploy 스크립트에는 이 옵션이 없다.

~~~powershell
Set-Location "$root\portfolio-server-main"
& $w deploy --keep-vars
if ($LASTEXITCODE) { throw 'Worker 배포 실패' }
Set-Location "$root\portfolio-client-main"
& $w pages deploy dist --project-name=portfolio-client --branch=main
if ($LASTEXITCODE) { throw 'Pages 배포 실패' }
Set-Location $root
~~~

Pages는 Git 연동 없이 dist만 직접 업로드한다. 서버 폴더와 루트 전체를 업로드하지 않는다. 운영 기본 주소에서 새 HTML이 빌드한 JS 파일을 가리키는지 확인하고 /login 직접 진입, Worker 응답과 CORS, 새로고침 세션 복구를 검사한다. 문제가 있으면 Pages 배포 이력과 Worker 버전을 각각 대조한다. 기존 화면으로 되돌릴 때는 호환되는 이전 클라이언트와 서버 버전을 함께 검토한다.

## 9. 최근 운영 배포와 확인 순서

2026-12-18 한국 시각 오후 3시 53분경 배포했다. 두 프로젝트의 tsc --noEmit과 클라이언트 Vite 빌드가 성공했다. 리뷰에서 발견한 여섯 문제는 이 배포에 그대로 남아 있다.

| 구분 | 확인한 값 |
| --- | --- |
| 운영 사이트 | [portfolio-client-5b0.pages.dev](https://portfolio-client-5b0.pages.dev/) |
| Pages | portfolio-client, Production main, 183a9f6d-3f94-4973-8dff-985b729de171 |
| 해당 빌드 | [183a9f6d 배포](https://183a9f6d.portfolio-client-5b0.pages.dev/), index-CeJtAdCN.js. 로그인 확인은 CORS 허용된 운영 사이트에서 한다. |
| 이전 Pages | 22fbd73e-9178-4c86-813d-f71a7b9a3291 |
| Worker | [portfolio-server.kyyyy8629.workers.dev/portfolio](https://portfolio-server.kyyyy8629.workers.dev/portfolio), 버전 84cd612c-2cf5-491e-9817-a4127737dc78, 트래픽 설정 100% |
| 이전 Worker | b696d4c5-e94a-40c6-bd5a-ff0bdd26b6f2 |
| 운영 설정 | 운영용 방문 코드 키 최초 설정 및 실제 입장 검증이 남아 있다. 기존 키는 임의로 교체하지 않는다. |

운영 Pages의 /, /login, /admin, /tech/drizzle.svg와 새 JS는 HTTP 200이었다. /admin의 200은 SPA HTML 응답이다. 새 Chrome 프로필에서 로그인 모달까지 렌더링됐다. 기존 테스트 환경에서 workers.dev 도메인의 DNS는 해석됐으나 curl은 443 TCP 연결 단계에서 시간 초과됐고 Chrome도 /auth/refresh와 /portfolio 응답을 받지 못했다. 이 결과만으로 네트워크 차단이나 서버 장애를 단정할 수 없다. 운영 관리자 로그인, 세션 복구, 방문 코드 발급·입장까지 성공한 것으로 보고하지 않는다.

**다음 세션 체크리스트**

1. 다른 네트워크에서 운영 사이트를 열고 개발자 도구 Network에서 /auth/refresh와 /portfolio 응답을 본다. 별도 로그인이 없는 경우 보호된 목록의 401은 정상적인 연결 신호다. 아래 요청은 읽기 전용이다.

~~~powershell
curl.exe -i --max-time 15 -H "Origin: https://portfolio-client-5b0.pages.dev" https://portfolio-server.kyyyy8629.workers.dev/portfolio
~~~

2. 계속 시간 초과라면 Worker 배포 상태와 workers.dev 경로, DNS·네트워크, 요청이 Worker 로그에 도착하는지를 구분해 확인한다. 운영 계정 초기화나 D1 재구축으로 연결 문제를 해결하려 하지 않는다.
3. 운영 담당자의 명시적 승인 후 최초 설정을 진행한다. 등록 전 최신 Worker의 일반 변수와 시크릿 이름, 운영 access_codes 전체 건수를 다시 확인한다. 이미 값이 있거나 과거 발급 코드가 있으면 교체하지 않는다. 키 교체 시 기존 코드 조회와 표시가 불가능해질 수 있다. 키의 실제 값은 공유 문서에 남기지 않는다.
4. 최초 등록 후 Worker 버전이 달라질 수 있다. 최신 배포 ID와 기존 JWT·D1 바인딩 보존을 확인하고 이 문서에 덧붙인다. 운영 관리자는 기존 계정을 사용한다. 코드 발급과 입장, 접속 배지, 새로고침, 로그아웃을 검증할 때 실제 운영 기록이 생긴다는 점을 고려한다.
5. 운영 상태 확인 후 6절의 미해결 항목부터 우선순위에 맞춰 작업한다. DB 마이그레이션을 반복하거나 이미 완료한 배포를 이유 없이 재실행할 필요는 없다.
