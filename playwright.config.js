import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'tests/browser',fullyParallel:false,workers:1,use:{baseURL:'http://127.0.0.1:5180',headless:true,channel:process.env.PLAYWRIGHT_CHANNEL||'msedge'},webServer:[
 {command:'node server.mjs --dev',url:'http://127.0.0.1:5180',env:{PORT:'5180'},reuseExistingServer:false},
 {command:'node server.mjs',url:'http://127.0.0.1:5181',env:{PORT:'5181'},reuseExistingServer:false}
],reporter:'list'});
