import {test,expect} from '@playwright/test';
const uid='11111111-1111-4111-8111-111111111111';
const user={id:uid,email:'alice@example.com',aud:'authenticated',role:'authenticated',identities:[{provider:'email',id:uid,user_id:uid}],app_metadata:{provider:'email'},user_metadata:{nickname:'Alice'},created_at:'2026-01-01T00:00:00Z'};
test('real Supabase SDK handles email confirmation, login, restored session and logout',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/src/config/supabase-config.js',route=>route.fulfill({contentType:'text/javascript',body:"export const supabaseConfig={url:'https://mock.supabase.co',key:'public-test-key'};"}));
 await page.route('**/api/config',route=>route.fulfill({json:{mapsKey:'',routes:false,weather:false}}));
 await page.route('https://mock.supabase.co/**',route=>{
  const url=route.request().url();
  if(url.includes('/auth/v1/signup'))return route.fulfill({json:{user,session:null}});
  if(url.includes('/auth/v1/token'))return route.fulfill({json:{access_token:'test-access-token',refresh_token:'test-refresh-token',expires_in:3600,token_type:'bearer',user}});
  if(url.includes('/auth/v1/user'))return route.fulfill({json:user});
  if(url.includes('/auth/v1/logout'))return route.fulfill({status:204});
  if(url.includes('/rest/v1/profiles'))return route.fulfill({json:{uid,nickname:'Alice',email:user.email,role:'user',photoURL:'',background:'night',backgroundURL:''}});
  return route.abort();
 });
 await page.goto('/');
 await page.getByLabel('사용자 전환',{exact:true}).click();await page.getByRole('button',{name:'+ 프로필 추가',exact:true}).click();
 await page.locator('[name=nickname]').fill('Alice');await page.locator('[name=email]').fill(user.email);await page.locator('[name=password]').fill('secret123');await page.locator('[name=confirm]').fill('secret123');
 await page.getByRole('button',{name:'가입하고 시작하기',exact:true}).click();await expect(page.locator('.account-feedback')).toContainText('인증 링크');
 await page.getByRole('button',{name:'이미 계정이 있나요?',exact:true}).click();await page.locator('[name=email]').fill(user.email);await page.locator('[name=password]').fill('secret123');await page.getByRole('button',{name:'로그인',exact:true}).click();
 await expect(page.locator('.header-welcome')).toContainText('Alice');await page.reload();await expect(page.locator('.header-welcome')).toContainText('Alice');
 await page.getByLabel('사용자 전환',{exact:true}).click();await page.getByRole('button',{name:/SSAFY 기본 계정/}).click();await expect(page.locator('.header-welcome')).toContainText('SSAFY');
 expect(errors).toEqual([]);
});
