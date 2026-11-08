import {test,expect} from '@playwright/test';
test('production bundle mounts Vue views and serves only public build files',async({page,request})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://**/*',r=>r.abort());
 await page.route('**/api/config',r=>r.fulfill({json:{mapsKey:'',routes:false,weather:false}}));
 await page.goto('http://127.0.0.1:5181/');
 await expect(page.locator('.profile-heading')).toContainText('SSAFY');
 await page.locator('[data-screen="logs"]').click();await expect(page.locator('canvas')).toHaveCount(4);await expect(page.locator('.log-status')).toContainText('내 로그를 보려면 회원으로 로그인');
 await page.locator('[data-screen="weather"]').click();await expect(page.locator('.forecast-card')).toHaveCount(8);
 for(const path of ['/.env','/server/api.mjs','/server.mjs','/src/App.vue','/public/index.html','/%2Fserver.mjs']){
  const response=await request.get('http://127.0.0.1:5181'+path);expect(response.status()).toBe(404);
 }
 expect(errors).toEqual([]);
});
