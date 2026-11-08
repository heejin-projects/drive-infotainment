# 프로젝트 개요

## 주요 기능

| 화면 | 기능 |
| --- | --- |
| 홈 | 사용자 정보, 지도·날씨, 바로가기 |
| 내비게이션 | 장소·최근 검색, 현재 위치, 경로 안내 |
| 날씨 | 위치 기반 5일 예보 |
| 로그 | 파일 업로드, 필터, 주행 통계·차트, 원본 보기 |
| AI 챗봇 | Gemini 주행 분석, 대화 저장, 음성 입력·읽기 |
| 사용자 전환 | 이메일·Google 로그인, 회원가입 |
| 설정 | 닉네임, 프로필 사진·기본 이미지 복원, 배경·색상, 회원 관리 |

## 계정 권한

- **일반 회원:** 본인 운전자 UID의 로그 조회·분석. 챗봇 운전자 선택칸은 숨깁니다.
- **관리자:** 전체 로그·회원 조회. 챗봇에서 이메일로 운전자를 선택합니다.
- **최고관리자:** 관리자 기능과 다른 회원의 관리자 권한 부여·해제.
- **기본 계정:** 개인 설정·로그·챗봇 이용 제한.

개인 설정·로그·대화는 Supabase에 저장하며 대화는 본인만 조회합니다. 최근 검색과 위치는 브라우저에 저장합니다.
배터리·주행 가능 거리는 예시 값이며 지도·날씨도 연결 상태에 따라 예시 데이터를 표시합니다.

## 사용 기술

| 구분 | 기술과 용도 |
| --- | --- |
| 화면 | Vue 3, JavaScript, HTML·CSS — 반응형 UI와 상태 관리 |
| 개발·빌드 | Vite — 개발 서버와 배포 파일 생성 |
| 서버 | Node.js HTTP 서버 — 앱 제공, 외부 API 중계, 인증 확인 |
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
| `shared/` | 브라우저·서버 공용 로그 파서 |
| `supabase/migrations/` | 테이블·접근 권한·저장 함수 SQL |
| `public/` | 이미지(`assets`), 예제 로그(`samples`), 라이선스(`vendor`) |
| `tests/` | 단위 테스트, 브라우저 테스트(`browser`), 테스트 데이터(`fixtures`) |
| `docs/` | 사용 안내와 원본 명세서 |

- 앱 진입점: `src/main.js`, `src/App.vue`
- 서버 진입점: `server.mjs`
- 연결 정보: `.env` / 작성 예시: `.env.example`
- 자동 생성 폴더: `node_modules/`, `dist/`, `test-results/` (Git 제외)
