# Supabase 설정

## 연결

1. 새 프로젝트의 SQL Editor에서 [초기 SQL](../supabase/migrations/202611050001_initial.sql)을 한 번 실행합니다. 이미 적용했다면 다시 실행하지 않습니다.
2. `.env`에 아래 값을 입력합니다. URL 끝에 `/rest/v1/`은 붙이지 않습니다.

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLIC_KEY
```

브라우저에 공개되는 값이므로 Publishable key 또는 anon key를 사용합니다. Secret·service_role 키는 넣지 않습니다.

3. Google 로그인·이메일 인증 후 돌아올 주소를 Authentication → URL Configuration에서 확인합니다. 로컬 주소는 `http://127.0.0.1:5173`이며, Site URL은 기본 복귀 주소, Redirect URLs는 추가로 허용할 주소 목록입니다. 이미 현재 주소로 정상 복귀한다면 중복 등록할 필요는 없습니다. 이메일·비밀번호 로그인 자체에는 화면 이동이 없습니다.
4. 이메일 인증이 켜져 있으면 인증 후 로그인합니다. Google 로그인은 Google provider에 OAuth Client ID·Secret을 설정하고, 표시된 callback URL을 Google에 등록합니다.
5. [실행 안내](run.md)에 따라 서버를 시작합니다.

## 데이터 확인

| 위치 | 내용 |
| --- | --- |
| Authentication → Users | 로그인 계정과 UID |
| Table Editor → `profiles` | 프로필·이메일·역할 |
| Table Editor → `raw_telematics_logs` | 원본 로그 |
| Table Editor → `telematics_logs` | 정제 로그 |
| Table Editor → `chat_turns` | 챗봇 질문·답변 |
| Storage → `profile-images` | 공개 프로필·배경 이미지 |

회원별 접근은 DB 정책(RLS)으로 제한합니다. 자세한 권한은 [프로젝트 개요](overview.md)을 참고하세요.

## 최고관리자 지정

앱에서 가입한 계정의 UID로 SQL Editor에서 실행합니다. 이후 앱의 설정 → 회원 관리에서 다른 회원에게 관리자 권한을 부여할 수 있습니다.

```sql
update public.profiles
set role = 'superadmin'
where uid = '실제-Supabase-사용자-UUID';
```

## 예제 로그

[예제 파일](../public/samples/vehicle_logs_1000_supabase_uids.txt)은 사용자 5명의 1,000행 로그이며 Supabase UID로 변경되어 있습니다. 앱의 로그 화면에서 업로드합니다.

일반 회원은 로그 두 번째 필드의 UID가 본인과 일치해야 조회할 수 있습니다. 계정을 다시 만들면 새 UID에 맞춰 파일도 변경해야 합니다. 파일 수정은 이미 DB에 저장된 로그에 자동 반영되지 않습니다. 기존 Firebase 계정·사진·대화는 자동 이전되지 않았습니다.
