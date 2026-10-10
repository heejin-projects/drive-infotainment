# AURA DRIVE

1회차 명세서를 바탕으로 만든 차량용 인포테인먼트 웹사이트입니다. 홈, 내비게이션, 날씨를 고정 하단 메뉴로 전환합니다.

## 실행

Node.js 22.13 이상을 사용합니다.

```sh
npm ci
npm run dev
```

터미널에 표시된 Local URL(기본 http://127.0.0.1:5173)을 열어 주세요.

Windows에서 npm 실행 래퍼 문제가 발생하면 Node로 실제 npm-cli.js를 실행하여 설치하고, `node scripts/run-framework.mjs dev`로 시작할 수 있습니다.

## 현재 동작과 API 연결

API 키가 없는 첫 실행은 **명시적인 데모 모드**입니다. 데모 지도는 직접 작성한 SVG이며 실제 도로 지도가 아닙니다. 차량 배터리·주행 가능 거리, 경로 시간·거리, 예보는 예시 데이터입니다. 실제 차량/OBD 연결이나 음성 턴바이턴 안내는 포함하지 않습니다.

- 데모 검색: 서울숲, 코엑스, 한강공원, 카페, 서울역, 충전소, 강남역.
- 검색 기록과 운전자 이름은 현재 브라우저 localStorage에만 저장됩니다.
- API 키가 연결되면 Kakao 지도/장소 검색, Kakao Mobility 경로, OpenWeatherMap 예보를 사용합니다.
- 위치 버튼을 누르면 브라우저 위치 권한을 요청합니다. 기본 좌표는 서울 강남구입니다. 데모 지도는 위치 권한과 관계없이 서울 예시 지도를 표시합니다.
- 경로를 선택하면 목적지 마커와 경로 선, 예상 거리·시간을 표시합니다. 실시간 이동 추적이나 교통정보 갱신은 구현 범위에 포함되지 않습니다.

`.env.example`을 참고해 로컬의 **.dev.vars** 파일에 아래 변수를 설정한 후 개발 서버를 재시작합니다. .dev.vars 및 .env 파일은 Git에서 제외됩니다.

| 변수 | 용도 | 공개 여부 |
| --- | --- | --- |
| KAKAO_MAPS_JAVASCRIPT_KEY | Kakao Maps JavaScript SDK 및 장소 검색 | SDK 로딩을 위해 브라우저에 제공되는 키 |
| KAKAO_MOBILITY_REST_KEY | 자동차 길찾기 API | 서버 전용 |
| OPENWEATHER_API_KEY | 5일/3시간 단위 예보 | 서버 전용 |

Kakao Developers에서 사이트의 개발/배포 도메인을 허용하고 지도 및 길찾기 API 사용 권한을 설정해야 합니다. 배포 사이트의 키는 Sites 런타임 환경변수에 설정합니다. REST API 키를 클라이언트 코드나 NEXT_PUBLIC_ 변수에 넣지 않습니다.

구현 참고: [Kakao Maps](https://apis.map.kakao.com/web/documentation/), [Kakao Mobility](https://developers.kakaomobility.com/guide/navi-api/directions), [OpenWeatherMap](https://openweathermap.org/api/forecast5).

## 명세서 대응

| 요구사항 | 구현 |
| --- | --- |
| F101 | 다크 테마 태블릿 프레임, 지도, 위치 마커, KST 시계, 날씨 상태바 |
| F102 | 홈·프로필·하단 메뉴에서 내비게이션 전환 |
| F103 | 키워드 검색, 이름·주소·분류 결과, 빈 결과/실패 처리 |
| F104 | 목적지 선택, 마커, 경로 Polyline, 시간·거리 카드 |
| F105 | 위치 기반 5일 예보, 3시간 간격 8개씩 5구간, 날짜·기온·습도·풍속 |
| F106 | 이전 검색 8개 저장 및 입력 문자열 기반 자동완성 |
| F107 | 가로/세로 스크롤 전환, 기본/간결한 카드 스타일 |
| F108 | 현재 위치 마커, 경로 색상 3종, 경로 굵기 전환 |

프레임워크는 React/TypeScript와 Vinext를 사용하며 CSS와 SVG는 직접 작성했습니다. 외부 API 비동기 통신에는 Axios를 사용합니다. API가 연결되기 전에는 F103~F105의 실제 서비스 동작 검증을 완료한 상태가 아닙니다.

## 구조

- `app/page.tsx`: 화면, 검색/예보 상태, 설정, 오류 안내
- `app/ui/maps.tsx`: 데모 SVG, Kakao 지도, 마커/경로 컴포넌트
- `app/ui/data.ts`: 타입과 분리된 데모 데이터
- `app/api/[service]/route.ts`: 설정/날씨/길찾기 서버 API
- `app/globals.css`: 태블릿/데스크톱/모바일 레이아웃
- `.openai/hosting.json`: Sites 배포 식별자 및 설정

## 검증

- TypeScript: `npx tsc --noEmit`
- 빌드: `npm run build` 또는 `node scripts/run-framework.mjs build`
- 브라우저 회귀 검사: 실행 중인 미리보기에 `node scripts/qa.cjs`
  - Playwright 설치가 필요합니다. 공유 런타임을 사용한다면 PLAYWRIGHT_MODULE 환경변수에 해당 모듈 경로를 지정합니다.
  - 로컬 Edge를 headless로 실행합니다.
  - 검색, 빈 결과, 자동완성/저장, 경로, 40개 예보, 카드 전환, 프로필 저장, 390px 화면 넘침, API 입력 오류 및 누락 키 응답을 검사합니다.
- 데모 기능에 대한 브라우저 검사와 타입 검사를 통과했습니다.
- 실제 Kakao/OpenWeather API 응답은 키 미제공으로 통합 검증하지 않았습니다.

## 실행 화면

![홈](docs/screenshots/home-desktop.png)
![내비게이션](docs/screenshots/navigation-desktop.png)
![날씨](docs/screenshots/weather-desktop.png)

