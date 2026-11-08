import {test,expect} from '@playwright/test';
import {mockServices} from './mocks.js';
test.beforeEach(async({page})=>{await mockServices(page);await page.goto('/');});
test('Vue screens: navigation, weather, profiles, auth, settings and role permissions',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await expect(page.locator('.profile-heading')).toContainText('SSAFY');
 await page.locator('[data-screen="navigation"]').click();await page.getByLabel('목적지 검색').fill('서울숲');await page.getByRole('button',{name:'검색',exact:true}).click();
 await expect(page.locator('.place-result')).toHaveCount(1);await page.locator('.place-result').click();await expect(page.locator('.route-card')).toContainText('서울숲');
 await page.getByLabel('지도 설정',{exact:true}).click();await page.getByLabel('골드 경로').click();await page.getByLabel('굵은 경로선').click();await page.getByLabel('설정 닫기').click();
 await page.locator('[data-screen="weather"]').click();await expect(page.locator('.forecast-card')).toHaveCount(8);await page.getByRole('button',{name:'내일',exact:true}).click();await page.getByLabel('날씨 카드 스타일 변경').click();await expect(page.locator('.forecast-list')).toHaveClass(/compact/);
 await page.locator('[data-screen="chat"]').click();await expect(page.getByRole('dialog')).toContainText('회원 로그인');await page.getByRole('button',{name:'닫기',exact:true}).click();
 await page.getByLabel('사용자 전환',{exact:true}).click();await page.getByRole('button',{name:/Alice/}).click();await page.locator('[name="email"]').fill('alice@example.com');await page.locator('[name="password"]').fill('secret123');await page.getByRole('button',{name:'로그인',exact:true}).click();await expect(page.locator('.header-welcome')).toContainText('Alice');
 await page.getByLabel('설정',{exact:true}).click();await page.locator('[name="nickname"]').fill('새 닉네임');await page.getByRole('button',{name:'닉네임 저장'}).click();await expect(page.locator('.header-welcome')).toContainText('새 닉네임');
 await page.getByRole('button',{name:'배경화면',exact:true}).click();await page.getByRole('button',{name:'포레스트',exact:true}).click();await expect(page.locator('.tablet')).toHaveAttribute('data-background','forest');
 await page.getByRole('button',{name:'색상 설정',exact:true}).click();await page.getByRole('button',{name:'로즈',exact:true}).click();await expect(page.locator('.tablet')).toHaveAttribute('data-ui-accent','#efb4b8');
 await expect(page.locator('[data-pane="admin"]')).toHaveCount(0);
 await page.evaluate(()=>__qa.emitAccount({...__qa.account,role:'superadmin'}));await page.locator('[data-pane="admin"]').click();await page.getByRole('button',{name:'관리자 부여'}).click();await page.getByRole('button',{name:'권한 변경',exact:true}).click();await expect.poll(()=>page.evaluate(()=>__qa.roles)).toEqual([{uid:'other',role:'admin'}]);
 await page.evaluate(()=>__qa.emitAccount({...__qa.account,role:'user'}));await expect(page.locator('[data-pane="admin"]')).toHaveCount(0);await expect(page.locator('.members-list')).toHaveCount(0);
 expect(errors).toEqual([]);
});
test('logs upload, analytics filters/live updates, chart lifecycle and mobile scroll',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.evaluate(()=>__qa.emitAccount({uid:'3d56fbec-5d90-4a75-9973-69848475f7f1',nickname:'SSAFY',role:'user'}));
 await page.locator('[data-screen="logs"]').click();await page.getByRole('button',{name:'1,000행 예제'}).click();await expect(page.locator('.log-feedback')).toContainText('정제 완료');await expect(page.getByRole('button',{name:'다시 연결'})).toHaveCount(0);await expect(page.locator('.driving-record')).toHaveCount(50);
 await expect(page.locator('.bottom-bar nav button')).toHaveCount(5);await expect.poll(()=>page.evaluate(()=>__qa.logListeners.size)).toBe(1);await expect(page.locator('.records-meta')).toContainText('179');await expect(page.locator('canvas')).toHaveCount(4);await page.locator('#log-keyword').fill('no-match-unique');await expect(page.locator('.records-meta')).toContainText('조회 0');await expect(page.locator('.records-empty')).toContainText('조건에 맞는 기록이 없습니다');await page.locator('#log-keyword').fill('');await page.locator('.record-toggle').first().click();await expect(page.locator('.record-source pre')).not.toBeEmpty();await expect(page.locator('.record-expanded')).toHaveCount(1);await page.locator('.record-toggle').first().click();await expect(page.locator('.record-expanded')).toHaveCount(0);
 await expect(page.locator('#log-level option[value="ERROR"]')).toHaveCount(0);await expect(page.locator('#log-level option')).toHaveText(['모든 등급','INFO','WARNING','CRITICAL']);
 await page.locator('#log-level').selectOption('WARNING');await expect(page.locator('tbody tr').first().locator('td').nth(1)).toHaveText('WARNING');
 await page.locator('#log-start').fill('2099-01-01');await page.locator('#log-end').fill('2020-01-01');await expect(page.locator('.log-filter-error')).toContainText('시작일');await page.getByRole('button',{name:'초기화'}).click();
 await page.evaluate(()=>{__qa.rows.push({id:'new',timestamp:Date.now(),user:'3d56fbec-5d90-4a75-9973-69848475f7f1',level:'WARN',message:'live-record',metrics:{speed:222,engineTemperature:150}});__qa.emitLogs();});await expect(page.locator('.records-meta')).toContainText('180');await page.locator('#log-keyword').fill('live-record');await expect(page.locator('.analytics-summary')).toContainText('222');
 await page.locator('.analytics-thresholds summary').click();await page.locator('[name="speed"]').fill('250');await page.locator('[name="engineTemperature"]').fill('200');await page.getByRole('button',{name:'기준 적용'}).click();await expect(page.locator('.analytics-alert')).toContainText('기준 초과 기록 0건');
 await page.setViewportSize({width:390,height:844});await page.locator('.analytics-next').scrollIntoViewIfNeeded();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:'test-results/vue-mobile.png',fullPage:true});
 await page.locator('[data-screen="home"]').click();await expect.poll(()=>page.evaluate(()=>__qa.logListeners.size)).toBe(0);
 await page.locator('[data-screen="logs"]').click();await expect.poll(()=>page.evaluate(()=>__qa.logListeners.size)).toBe(1);
 await page.evaluate(()=>__qa.logError({code:'permission-denied'}));await expect(page.locator('.log-status')).toContainText('연결 실패');await page.getByRole('button',{name:'다시 연결'}).click();await expect(page.locator('.log-status')).toHaveCount(0);await expect(page.getByRole('button',{name:'다시 연결'})).toHaveCount(0);
 expect(errors).toEqual([]);
});
test('durable chat, retry, account switch and duplicate signup validation',async({page})=>{
 let fail=true;
 await page.route('**/api/chat',async route=>{
  if(route.request().method()==='GET'){await route.fulfill({json:{configured:true}});return;}
  if(fail){fail=false;await route.fulfill({status:502,json:{error:'테스트 응답 실패'}});return;}
  const {turnId}=route.request().postDataJSON();await page.evaluate(id=>{const t=__qa.turns.find(t=>t.id===id);Object.assign(t,{status:'complete',answer:'안전 운전하세요.',updatedAt:new Date().toISOString()});__qa.emitTurns();},turnId);
  await route.fulfill({json:{reply:'안전 운전하세요.'}});
 });
 await page.evaluate(()=>__qa.emitAccount({uid:'alice',nickname:'Alice',role:'user'}));await page.locator('[data-screen="chat"]').click();await page.locator('.chat-tts').click();await page.locator('.chat-input').fill('운전 습관 분석해 줘');await page.locator('.chat-send').click();await expect(page.locator('.chat-retry')).toBeVisible();await page.locator('.chat-retry').click();await expect(page.locator('.chat-message.assistant')).toContainText('안전 운전하세요.');
 await page.locator('[data-screen="home"]').click();await expect.poll(()=>page.evaluate(()=>__qa.historyListeners.size)).toBe(0);await page.locator('[data-screen="chat"]').click();await expect(page.locator('.chat-message.assistant')).toContainText('안전 운전하세요.');
 await page.evaluate(()=>__qa.emitAccount({uid:'default',nickname:'SSAFY',role:'default'}));await expect(page.locator('.workspace')).toHaveClass('workspace home');
 await page.getByLabel('사용자 전환',{exact:true}).click();await page.getByRole('button',{name:'+ 프로필 추가',exact:true}).click();await page.locator('[name="email"]').fill('duplicate@example.com');await expect(page.locator('.email-check')).toContainText('이미 가입');await expect(page.getByRole('button',{name:'가입하고 시작하기'})).toBeDisabled();
});
