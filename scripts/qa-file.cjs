const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true});try{const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto(pathToFileURL(path.resolve('index.html')).href);
await page.getByRole('heading',{name:'어디로 떠나볼까요?'}).waitFor();
await page.getByRole('navigation',{name:'주 메뉴'}).getByRole('button',{name:'내비게이션',exact:true}).click();
await page.getByRole('textbox',{name:'목적지 검색'}).fill('코엑스');await page.getByRole('button',{name:'검색',exact:true}).click();await page.locator('.place-result').click();await page.getByText('데모 경로 미리보기').waitFor();
await page.screenshot({path:'outputs/vanilla-file-mobile.png',fullPage:true});
await page.getByRole('navigation',{name:'주 메뉴'}).getByRole('button',{name:'날씨',exact:true}).click();if(await page.locator('.forecast-card').count()!==8)throw Error('File forecasts');
await page.getByRole('button',{name:'날씨 스크롤 방향 전환'}).click();await page.locator('.forecast-list.vertical').waitFor();
await page.getByRole('button',{name:'설정',exact:true}).click();await page.keyboard.press('Escape');if(await page.locator('.modal-backdrop').count())throw Error('Modal close');
if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('Mobile overflow');if(errors.length)throw Error(errors.join('\n'));
console.log('PASS: direct file opening, search, route, weather, layout toggle, dialog, mobile, zero runtime errors.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});

