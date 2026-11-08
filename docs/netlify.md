# Netlify CLI 배포

GitHub 없이 로컬 프로젝트의 화면과 Functions를 함께 업로드합니다. Node.js 22.12 이상과 Netlify 계정이 필요합니다.

## 1. 로그인 및 첫 업로드

`package.json`과 `netlify.toml`이 있는 프로젝트 최상위 폴더에서 실행합니다.

```powershell
cd "C:\Users\naaha\Project\차량용 임포테인먼트-supabase"
npm ci
npx netlify-cli login
npx netlify-cli deploy
```

브라우저에서 로그인을 허용한 뒤, CLI 안내에서 새 사이트 생성(Create a new site) 또는 기존 사이트 연결을 선택합니다. `netlify.toml` 설정으로 빌드와 Functions 업로드가 진행되고 미리보기 주소가 발급됩니다.

## 2. 환경변수 등록

Netlify 웹에서 생성된 프로젝트의 **Environment variables**에 로컬 `.env` 값을 등록합니다. `.env`는 서버 환경변수로 자동 등록되지 않습니다.

| 환경변수 | 범위 |
| --- | --- |
| `VITE_SUPABASE_URL` | Builds, Functions |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Builds, Functions |
| `KAKAO_MAPS_JAVASCRIPT_KEY` | Functions |
| `KAKAO_MOBILITY_REST_KEY` | Functions |
| `OPENWEATHER_API_KEY` | Functions |
| `GEMINI_API_KEY` | Functions |
| `GEMINI_MODEL` | Functions |

범위를 선택할 수 없다면 모든 범위에 적용합니다. 정식 배포용 Production 컨텍스트에 값을 설정하세요. Supabase 키는 공개 publishable 또는 anon 키를 사용하고, 서버 전용 키에는 `VITE_` 접두사를 붙이지 않습니다.

## 3. 정식 배포

```powershell
npx netlify-cli deploy --prod
```

발급된 HTTPS 주소를 다음 서비스에 등록합니다.

- **Kakao Developers:** 웹 사이트 도메인
- **Supabase → Authentication → URL Configuration:** Site URL과 Redirect URLs

사이트에서 로그인·지도·날씨·챗봇을 확인합니다. DB 초기 설정은 [Supabase 안내](supabase.md)를 참고하세요.

코드나 환경변수를 변경한 후에도 `npx netlify-cli deploy --prod`로 다시 배포합니다. `dist` 폴더만 드래그해서 올리면 Functions가 빠지므로 CLI를 사용하세요.

[Netlify CLI 공식 안내](https://docs.netlify.com/api-and-cli-guides/cli-guides/get-started-with-cli/)
