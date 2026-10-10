const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs=require('node:fs/promises');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});const context=await browser.newContext({baseURL:'http://127.0.0.1:5173',viewport:{width:1440,height:1000}});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:5173/');await page.getByRole('heading',{name:'어디로 떠나볼까요?'}).waitFor();await page.waitForTimeout(1200);await fs.mkdir('outputs',{recursive:true});await page.screenshot({path:'outputs/home-desktop.png',fullPage:true});
 await page.getByRole('navigation',{name:'주 메뉴'}).getByRole('button',{name:'내비게이션'}).click();
 await page.getByRole('textbox',{name:'목적지 검색'}).fill('서울숲');await page.getByRole('button',{name:'검색',exact:true}).click();await page.getByRole('button',{name:/서울숲 서울 성동구/}).click();await page.getByText('데모 경로 미리보기').waitFor();await page.screenshot({path:'outputs/navigation-desktop.png',fullPage:true});
 await page.getByRole('textbox',{name:'목적지 검색'}).fill('없는목적지');await page.getByRole('button',{name:'검색',exact:true}).click();await page.getByText('검색 결과가 없습니다.').waitFor();
 await page.getByRole('textbox',{name:'목적지 검색'}).fill('서울');await page.locator('.suggestions').getByRole('button',{name:'서울숲'}).waitFor();await page.locator('.suggestions').getByRole('button',{name:'서울숲'}).click();
 await page.getByRole('navigation',{name:'주 메뉴'}).getByRole('button',{name:'날씨',exact:true}).click();if(await page.locator('.forecast-card').count()<5)throw Error('Forecast minimum failed');await page.screenshot({path:'outputs/weather-desktop.png',fullPage:true});
 await page.getByRole('button',{name:'날씨 스크롤 방향 전환'}).click();if(!await page.locator('.forecast-list.vertical').count())throw Error('Vertical toggle failed');
 await page.getByRole('button',{name:'날씨 카드 스타일 변경'}).click();if(!await page.locator('.forecast-list.compact').count())throw Error('Style toggle failed');
 await page.getByRole('button',{name:'5일차',exact:true}).click();if(await page.locator('.forecast-card').count()!==8)throw Error('Forecast day failed');
 await page.getByRole('button',{name:'설정',exact:true}).click();await page.getByRole('textbox',{name:'운전자 이름'}).fill('테스트');await page.getByRole('button',{name:'라벤더 경로'}).click();await page.getByRole('button',{name:'굵은 경로선',exact:true}).click();await page.keyboard.press('Escape');
 await page.reload();await page.getByRole('heading',{name:/테스트님/}).waitFor();await page.getByRole('navigation',{name:'주 메뉴'}).getByRole('button',{name:'내비게이션'}).click();await page.getByRole('textbox',{name:'목적지 검색'}).fill('서울');await page.locator('.suggestions').getByRole('button',{name:'서울숲'}).waitFor();
 await page.setViewportSize({width:390,height:844});await page.getByRole('navigation',{name:'주 메뉴'}).getByRole('button',{name:'홈',exact:true}).click();await page.screenshot({path:'outputs/home-mobile.png',fullPage:true});if(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth))throw Error('Mobile overflow');
 await page.getByRole('navigation',{name:'주 메뉴'}).getByRole('button',{name:'날씨',exact:true}).click();await page.screenshot({path:'outputs/weather-mobile.png',fullPage:true});if(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth))throw Error('Weather mobile overflow');
 const config=await (await page.request.get('/api/config')).json();if(config.mapsKey!==''||config.routes||config.weather)throw Error('Unexpected configuration');
 for(const [url,status] of [['/api/weather?lat=999&lng=127',400],['/api/weather?lat=37&lng=127',503],['/api/directions?origin=x&destination=y',400],['/api/directions?origin=127,37&destination=127.1,37.1',503]]){const r=await page.request.get(url);if(r.status()!==status)throw Error(url+': '+r.status());}
 if(errors.length)throw Error(errors.join('\n'));console.log('PASS: navigation, search, empty state, autocomplete, route, 40 forecasts, layouts, profile persistence, mobile overflow, API errors; zero runtime errors');await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});



