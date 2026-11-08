# 실행 방법

Node.js **22.12 이상**이 필요합니다.

## 준비

[.env.example](../.env.example)을 참고해 `.env`에 Supabase·Kakao·OpenWeatherMap·Gemini 연결 정보를 입력합니다. Supabase 초기 설정은 [별도 안내](supabase.md)를 참고하세요.

## 실행

```powershell
npm ci
npm run dev
```

접속: [http://127.0.0.1:5173](http://127.0.0.1:5173) · 종료: `Ctrl+C`
사용 중에는 터미널을 열어두세요. `.env`나 서버 코드를 바꾸면 재시작합니다.

## 기타 명령

- `npm start`: 빌드 후 실행
- `npm run build`: 빌드만 수행
- `npm test`: 단위·DB 권한 검사
- `npm run test:browser`: Edge 브라우저 검사
