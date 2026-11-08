import {test,expect} from '@playwright/test';

for(const [mode,port] of [['development',5180],['production',5181]]){
 test(`${mode}: real account module loads without Firebase SDK requests or a Vite import error`,async({page})=>{
  const failures=[],sdkRequests=[];
  page.on('response',response=>{if(response.status()>=500)failures.push(response.url());});
  // Keep the real account/config import path; block only external SDK traffic.
  await page.route('https://**/*',route=>{
   if(route.request().url().includes('gstatic.com/firebasejs/'))sdkRequests.push(route.request().url());
   return route.abort();
  });
  await page.route('**/api/config',route=>route.fulfill({json:{mapsKey:'',routes:false,weather:false}}));
  await page.goto(`http://127.0.0.1:${port}/`);
  await expect(page.locator('.profile-heading')).toContainText('SSAFY');
  expect(sdkRequests).toEqual([]);
  await expect(page.locator('vite-error-overlay')).toHaveCount(0);
  expect(failures).toEqual([]);
 });
}
