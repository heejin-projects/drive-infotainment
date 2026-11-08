import {test,expect} from '@playwright/test';
import {mockServices} from './mocks.js';
test('desktop and mobile views fit the tablet and remain scrollable',async({page})=>{
 await mockServices(page);await page.setViewportSize({width:1440,height:1100});await page.goto('/');await page.evaluate(()=>__qa.emitAccount({uid:'3d56fbec-5d90-4a75-9973-69848475f7f1',nickname:'SSAFY',role:'user'}));
 for(const screen of ['home','navigation','weather','logs']){
  await page.locator(`[data-screen="${screen}"]`).click();
  if(screen==='logs'){await page.getByRole('button',{name:'1,000행 예제'}).click();await expect(page.locator('.log-feedback')).toContainText('정제 완료');}
  await page.screenshot({path:`test-results/vue-${screen}-desktop.png`,fullPage:true});
  await page.setViewportSize({width:390,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:`test-results/vue-${screen}-mobile.png`,fullPage:true});
  await page.setViewportSize({width:1440,height:1100});
 }
});
