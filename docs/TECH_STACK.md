# 부엉이 연구소 언어·기술 구성

작성일: 2026-12-20 / 기준: `main` 브랜치 `c7f5067`

## 1. 사용 언어

| 언어 | 사용 위치 | 역할 |
|---|---|---|
| Java 17 | `backend/src` | REST API, 예약·환불·매출 계산, 메일 발송, 스케줄 자동 생성 |
| JavaScript (JSX) | `frontend/src` | 회원·관리자 화면, API 호출, 화면용 데이터 계산 |
| TypeScript (TSX) | `frontend/src/components/common/Header.tsx` | 회원 공통 헤더. 이 파일에만 사용 |
| CSS | `frontend/src/**/*.css` | 화면 스타일 |
| HTML | `frontend/index.html` | React 진입 페이지 |

GitHub에는 HTML이 주 언어로 표시된다. 번들 분석 결과물인 `frontend/bundle-stats.html`(약 1.2MB)이 저장소에 포함되어 있기 때문이며, 직접 작성한 코드는 JavaScript와 Java가 대부분이다.

## 2. 프레임워크와 라이브러리

### 프론트엔드

| 항목 | 버전 | 용도 |
|---|---|---|
| React | 19.2 | 화면 구성 |
| Vite | 7.2 | 개발 서버, 빌드 |
| Ant Design | 6.0 | UI 컴포넌트 |
| React Router DOM | 7.9 | 화면 이동, 로그인 여부에 따른 접근 분기 |
| Axios / fetch | 1.13 / 브라우저 내장 | API 호출. 두 방식을 함께 사용 |
| Day.js | `package.json`에 없음 | 날짜 계산. 다른 패키지를 통해 설치되므로 직접 의존성으로 추가 필요 |

### 백엔드

| 항목 | 버전 | 용도 |
|---|---|---|
| Spring Boot | 4.0.0 | 서버 |
| Spring Data JPA | Boot 관리 버전 | DB 접근 |
| Spring Security | Boot 관리 버전 | 세션 인증, BCrypt 비밀번호 암호화 |
| Spring Mail | Boot 관리 버전 | 인증번호, 대기·만료 안내 메일 |
| MySQL Connector | 8.0.28 | MySQL `booking_database` 연결 |
| Lombok | Boot 관리 버전 | 반복 코드 생성 |

H2와 PostgreSQL 드라이버도 포함되어 있으나, 기본 설정은 MySQL을 사용한다.

## 3. 폴더 구조

```text
owl_booking/
├── backend/src/main/java/com/owl/booking/
│   ├── admin/controller, service    관리자·예약 API와 업무 로직
│   ├── common/controller, service   로그인, 회원, 마이페이지, 메일
│   ├── config/                      보안, CORS, 화면 경로 전달
│   ├── model/entity, dto, repository
│   └── utils/DataInitializer.java   초기 샘플 데이터
├── frontend/src/
│   ├── api/          엔티티별 API 호출
│   ├── components/   공통 레이아웃, 로그인 확인, 마이페이지 부품
│   ├── hooks/        세션·예약 상태 조회
│   ├── page/         화면. 파일 경로가 URL로 자동 등록됨
│   └── utils/        권한 경로, 예약·마이페이지 계산
├── docs/             기획서, 기술 문서
├── prd/PRD.md        제품 요구사항
└── erd/              DB 설계 파일
```

## 4. 로컬 실행

### 필요 프로그램

Git, Node.js, Java 17, MySQL

### 프론트엔드

```powershell
cd frontend
npm ci
npm run dev
```

- 주소: `http://localhost:5173`
- `/api` 요청은 `http://localhost:8080`으로 전달된다.
- 카카오 로그인 환경변수: `VITE_KAKAO_CLIENT_ID`, `VITE_KAKAO_REDIRECT_URI`

### 백엔드

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

- 주소: `http://localhost:8080`
- MySQL에 `booking_database`가 있어야 한다.
- 개인 설정은 `backend/src/main/resources/application-local.properties`에 작성한다. 이 파일은 Git에서 제외된다.
- **주의:** `spring.jpa.hibernate.ddl-auto=create` 설정 때문에 서버를 시작할 때마다 테이블이 새로 만들어지고 기존 데이터가 사라진다. 운영 DB에는 연결하지 않는다.

### 테스트

```powershell
cd frontend
node --test src/api/sessionApi.test.js src/utils/authRoutes.test.js src/utils/myPageData.test.js src/utils/reservationData.test.js
```

```powershell
cd backend
.\mvnw.cmd test
```

## 5. 배포 구성

| 영역 | 배포 위치 | 상태 |
|---|---|---|
| 시작 화면, 기획서, 프로토타입 | Cloudflare Pages | <https://owl-booking.pages.dev> |
| 서버 | Java 실행 환경이 있는 별도 호스팅 | 미정 |
| DB | MySQL 호스팅 | 미정 |

Cloudflare Pages는 정적 파일과 JavaScript 함수를 실행하므로 Spring Boot 서버를 올릴 수 없다.

서버가 없는 동안에는 실제 화면 코드에 샘플 데이터를 붙인 프로토타입을 제공한다. 샘플 데이터는 브라우저 탭에만 저장한다.

| 주소 | 내용 | 원본 |
|---|---|---|
| `/` | 시작 화면 | `frontend/cloudflare/index.html` |
| `/plan/` | 웹 기획서 | `frontend/cloudflare/plan/index.html` |
| `/proto/` | 프로토타입 | `frontend/src`, 샘플 응답은 `frontend/prototype` |

웹 기획서는 [서비스 기획서](SERVICE_PLAN.md)를 바탕으로 따로 작성했으므로, 내용을 바꾸면 두 파일을 함께 수정한다.

### 자동 배포

`frontend` 변경이 `main`에 병합되면 GitHub Actions(`.github/workflows/site.yml`)가 테스트와 빌드를 거쳐 배포한다. PR에서는 테스트와 빌드만 한다.

저장소의 Actions 비밀값 두 개가 필요하며, 없으면 배포 단계를 건너뛴다. **현재는 등록하지 않았으므로 병합 후 아래 방법으로 직접 배포한다.** API 토큰은 계정의 모든 Pages 사이트에 적용되므로, 등록하려면 `owl-booking` 전용 계정을 사용한다.

| 이름 | 값 |
|---|---|
| `CLOUDFLARE_API_TOKEN` | `Cloudflare Pages` 편집 권한만 있는 API 토큰 |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare 계정 ID |

### 직접 배포

`npm run build:site`는 세 주소의 파일을 `dist-site`에 모은다. 서비스용 `npm run build`에는 샘플 데이터가 포함되지 않는다.

```powershell
cd frontend
npm run build:site
npx wrangler pages deploy dist-site --project-name owl-booking --branch main
```

### 서버 연결 시 변경할 항목

1. 서비스 화면을 올릴 주소를 정하고, 그 주소의 `/api` 요청을 서버로 전달한다. 화면과 API의 주소가 같아져 세션 쿠키를 그대로 쓸 수 있다.
2. 서버의 `app.frontend-url`, `kakao.redirect-uri`와 카카오 개발자 콘솔의 Redirect URI를 배포 주소로 변경한다.
3. 운영용 설정을 분리하고 배포 전 점검을 완료한다.
