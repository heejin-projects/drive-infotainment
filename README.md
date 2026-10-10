# AURA DRIVE — HTML / CSS / JavaScript

React, TypeScript, Vite, Tailwind 없이 작성한 차량용 인포테인먼트 웹사이트입니다.
HTML의 template 요소와 일반 DOM 이벤트로 홈·내비게이션·날씨 화면을 전환합니다.

## 가장 간단한 실행

**index.html 파일을 브라우저로 열면 바로 실행됩니다.**
인터넷 연결이나 npm 설치 없이 데모 검색·경로·날씨·설정을 사용할 수 있습니다.
파일 URL에서는 브라우저에 따라 위치 권한과 검색 기록 저장이 제한될 수 있습니다.

## 로컬 서버 실행 (실제 API 연결 시 권장)

이 폴더에서 터미널을 열고 실행합니다. Node.js 22 이상이 필요합니다.

```sh
node server.mjs
```

브라우저에서 **http://127.0.0.1:5173** 을 엽니다. 종료는 Ctrl+C입니다.
`npm run dev`도 동일하게 동작하며 **npm install은 필요 없습니다.**

## 파일 구조

```text
index.html           화면 구조와 HTML 템플릿
styles.css           다크 테마와 모바일 대응 스타일
js/
  data.js            데모 장소·예보와 정적 SVG 아이콘
  maps.js            데모 지도, Kakao 지도·마커·경로 표시
  app.js             DOM 이벤트, 검색, 자동완성, 날씨·설정
vendor/
  axios.min.js       브라우저용 Axios (MIT)
  *-LICENSE.txt      외부 리소스 라이선스
favicon.svg          사이트 아이콘
server.mjs           선택 사항: 로컬 정적 파일/API 서버
api.mjs              선택 사항: 서버 측 날씨·길찾기 API
build.mjs            배포용 파일 포장 (변환/번들러 없음)
scripts/
  check.mjs          서버 API 및 배포 결과 검사
  qa.cjs             브라우저 기능 검사 (별도 Playwright 필요)
```

화면 구현에는 HTML/CSS/JavaScript를 사용합니다. 외부 API 요청에 Axios를 사용하며, 아이콘은 SVG 마크업입니다.
서버도 Node.js 기본 모듈과 표준 fetch만 사용합니다. 런타임 npm 의존성은 0개입니다.

## 동작 범위

- 홈/내비게이션/날씨 고정 메뉴, 한국 시간 시계, 차량용 다크 테마.
- 장소 이름/주소 검색, 결과 선택, 데모 또는 실제 경로 시각화.
- 최근 검색 8개 자동완성, 운전자 이름을 브라우저 localStorage에 저장.
- 3시간 단위 예보 40개, 8개씩 5구간, 가로/세로 스크롤, 카드 스타일 변경.
- 경로 색상 3종과 굵기 변경, 위치 버튼, API 실패 안내.
- 모바일 반응형, 설정창 키보드 포커스/닫기 처리.

**API 키가 없으면 데모 모드입니다.** 데모 지도는 직접 작성한 SVG입니다.
데모 검색에는 서울숲, 코엑스, 한강공원, 카페, 서울역, 충전소, 강남역 7개 장소가 있습니다.
경로 시간·거리, 날씨, 차량 배터리와 주행 가능 거리는 예시입니다.
실제 차량/OBD 연동, 음성 턴바이턴 안내와 실시간 주행 추적은 포함하지 않습니다.

## 실제 지도·날씨 API 연결

.env.example을 복사해 .env 파일을 만들고 아래 키를 설정한 후 `node server.mjs`를 실행합니다.
.dev.vars도 읽으며, 셸 환경변수로 설정한 값이 우선합니다.
**index.html을 파일로 직접 열 때는 데모 모드만 제공합니다.**

| 환경변수 | 용도 |
| --- | --- |
| KAKAO_MAPS_JAVASCRIPT_KEY | 지도 SDK 및 장소 검색. 브라우저에 공개되는 JavaScript 키 |
| KAKAO_MOBILITY_REST_KEY | 자동차 길찾기. 서버 전용 |
| OPENWEATHER_API_KEY | 5일/3시간 단위 예보. 서버 전용 |

Kakao 플랫폼에 로컬/배포 도메인을 등록하고 필요한 API 사용 권한을 설정합니다.
배포 사이트는 Sites 런타임 환경변수에 키를 설정합니다. .env와 .dev.vars는 업로드하지 않습니다.
JavaScript 파일에 REST API 비밀 키를 직접 넣지 않습니다.

참고 문서: [Kakao Maps](https://apis.map.kakao.com/web/documentation/), [Kakao Mobility](https://developers.kakaomobility.com/guide/navi-api/directions), [OpenWeatherMap](https://openweathermap.org/api/forecast5).

## 명세서 대응

| 번호 | 구현 |
| --- | --- |
| F101 | 다크 테마, 지도, 위치 마커, 시간/날씨 상태바 |
| F102 | 내비게이션 화면 전환 |
| F103 | 키워드 검색과 결과 목록 |
| F104 | 목적지 마커, 경로 선, 예상 거리/시간 |
| F105 | 날짜, 기온, 습도, 풍속을 담은 시간대별 예보 |
| F106 | 이전 검색 기록 기반 자동완성 |
| F107 | 가로/세로 스크롤, 기본/간결한 카드 |
| F108 | 경로 색상/굵기와 차량용 마커 |

실제 API 키가 제공되지 않아 실서비스 연동은 아직 검증하지 않았습니다.

## 검사와 배포

```sh
node build.mjs
node scripts/check.mjs
```

build.mjs는 원본 HTML/CSS/JS와 API를 단일 서버 모듈로 **포장만** 합니다.
로컬 실행에는 빌드가 필요 없습니다. 배포 사이트에서도 React 코드는 전송/실행되지 않습니다.

브라우저 검사는 로컬 서버 실행 후 `node scripts/qa.cjs`로 수행합니다.
별도의 Playwright와 Edge가 필요합니다. 공유 런타임이면 PLAYWRIGHT_MODULE 환경변수에 해당 모듈 경로를 지정합니다.
검사에는 화면 전환·검색·자동완성·경로·날씨·저장·모바일·API 오류가 포함됩니다.

## 화면

![홈](docs/screenshots/home-desktop.png)
![내비게이션](docs/screenshots/navigation-desktop.png)
![날씨](docs/screenshots/weather-desktop.png)

