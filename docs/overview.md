# 프로젝트 개요

AURA DRIVE는 Vue 3와 Supabase로 구현한 차량용 인포테인먼트 웹 포트폴리오입니다. 지도·날씨·주행 로그 분석·AI 챗봇을 한 화면 흐름으로 연결하며, Netlify에서 화면과 서버 API를 배포합니다.

[배포 사이트](https://drive-infotainment.netlify.app)

## 주요 기능

| 구분 | 기능 |
| --- | --- |
| 홈 | 사용자 정보, 지도·날씨, 바로가기 |
| 내비게이션 | 장소·최근 검색, 현재 위치, 경로 안내 |
| 날씨 | 위치 기반 5일 예보 |
| 로그 | 파일 업로드, 필터, 주행 통계·차트, 원본 보기 |
| AI 챗봇 | Gemini 주행 분석, 대화 저장, 음성 입력·읽기 |
| 사용자 전환 | 이메일·Google 로그인, 회원가입 |
| 설정 | 닉네임, 프로필 사진·기본 이미지 복원, 배경·색상, 회원 관리 |
| 계정 권한 | 기본 계정은 개인 설정·로그·챗봇 이용 제한, 일반 회원은 본인 로그 조회·분석, 관리자는 전체 로그·회원 조회 및 챗봇 운전자 선택, 최고관리자는 관리자 권한 부여·해제까지 가능 |

개인 설정·로그·대화는 Supabase에 저장하며 대화는 본인만 조회합니다. 최근 검색과 위치는 브라우저에 저장합니다.
배터리·주행 가능 거리는 예시 값이며 지도·날씨도 연결 상태에 따라 예시 데이터를 표시합니다.

## 화면 구성

- **상단 상태바:** 시간·날짜, 사용자 정보, 날씨, 설정·사용자 전환 버튼
- **중앙 콘텐츠:** 선택한 메뉴의 지도, 예보, 로그 분석, 대화 등 표시
- **하단 메뉴:** 홈 · 내비게이션 · 날씨 · 로그 · AI 챗봇 이동
- **계정 화면:** 사용자 전환에서 로그인·회원가입, 설정에서 개인화·권한별 회원 관리

## API 키 역할

연결 값은 로컬에서는 `.env`, 배포에서는 Netlify 환경변수로 관리합니다.

| 환경변수 | 역할 |
| --- | --- |
| `KAKAO_MAPS_JAVASCRIPT_KEY` | 브라우저 지도 표시·장소 검색. Kakao에 허용 웹 도메인 등록 |
| `KAKAO_MOBILITY_REST_KEY` | 서버에서 자동차 경로 조회 |
| `OPENWEATHER_API_KEY` | 서버에서 위치 기반 날씨 예보 조회 |
| `GEMINI_API_KEY` | 서버에서 주행 통계 기반 AI 답변 생성 |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | 브라우저·서버의 Supabase 연결에 사용하는 공개 키. 데이터 접근은 로그인·RLS로 제한 |
| `VITE_SUPABASE_URL` / `GEMINI_MODEL` | 키가 아닌 설정값: Supabase 프로젝트 주소 / Gemini 모델 이름 |

Mobility·OpenWeather·Gemini 키는 서버 전용 비밀값입니다. 지도 JavaScript 키와 Supabase 공개 설정은 브라우저에서 사용하며, Supabase service role·secret 키는 사용하지 않습니다.

## 사용 기술

| 구분 | 기술과 용도 |
| --- | --- |
| 화면 | Vue 3, JavaScript, HTML·CSS — 반응형 UI와 상태 관리 |
| 개발·빌드 | Vite — 개발 서버와 배포 파일 생성 |
| 서버·배포 | 로컬 Node.js HTTP 서버 / Netlify 정적 호스팅·Functions — 화면 제공, 외부 API 중계, 인증 확인 |
| 데이터·인증 | Supabase Auth·PostgreSQL·RLS·Realtime·Storage — 로그인, 접근 제어, 실시간 데이터, 사진 저장 |
| 지도·경로 | Kakao Maps JavaScript SDK, Kakao Mobility API |
| 날씨 | OpenWeatherMap API |
| AI | Gemini API — 주행 통계 기반 챗봇 답변 |
| 통신·차트 | Axios — HTTP 요청 / Chart.js — 주행 차트 |
| 브라우저 기능 | Geolocation, Web Speech API, localStorage — 위치·음성·로컬 설정 |
| 검증 | Node.js 테스트 러너, PGlite, Playwright — 단위·DB 권한·브라우저 검사 |

## 폴더 구조

| 경로 | 내용 |
| --- | --- |
| `src/` | Vue 앱: 화면(`views`), 공통 UI(`components`), 상태(`stores`), 연동(`services`), 분석(`models`), 설정(`config`) |
| `server/` | API 중계, 인증 확인, 챗봇 기록 저장 |
| `netlify/functions/` | Netlify 배포용 API 진입점 |
| `shared/` | 브라우저·서버 공용 로그 파서 |
| `supabase/migrations/` | 테이블·접근 권한·저장 함수 SQL |
| `public/` | 이미지(`assets`), 예제 로그(`samples`), 라이선스(`vendor`) |
| `tests/` | 단위 테스트, 브라우저 테스트(`browser`), 테스트 데이터(`fixtures`) |
| `docs/` | 사용 안내와 원본 명세서 |

- 앱 진입점: `src/main.js`, `src/App.vue`
- 서버 진입점: `server.mjs`
- 연결 정보: `.env` / 작성 예시: `.env.example`
- 자동 생성 폴더: `node_modules/`, `dist/`, `test-results/` (Git 제외)
