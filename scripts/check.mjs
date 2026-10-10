import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {handleAPI} from "../api.mjs";
import worker from "../dist/server/index.js";
const req=path=>new Request("https://drive.test"+path);
let response=await handleAPI(req("/api/config"));
assert.deepEqual(await response.json(),{mapsKey:"",routes:false,weather:false});
for(const [url,status] of [["/api/weather?lat=999&lng=127",400],["/api/weather?lat=37&lng=127",503],["/api/directions?origin=x&destination=y",400],["/api/directions?origin=127,37&destination=127.1,37.1",503],["/api/unknown",404]])assert.equal((await handleAPI(req(url))).status,status);
assert.equal((await handleAPI(new Request("https://drive.test/api/config",{method:"POST"}))).status,405);
const originalFetch=globalThis.fetch;
try {
  globalThis.fetch=async()=>Response.json({list:[{dt:1800000000,main:{temp:21.8,humidity:48},wind:{speed:2.34},weather:[{id:800,description:"맑음"}]}]});
  response=await handleAPI(req("/api/weather?lat=37&lng=127"),{OPENWEATHER_API_KEY:"test-only"});
  assert.equal(response.status,200);assert.deepEqual((await response.json()).list[0],{time:1800000000000,temp:22,humidity:48,wind:2.3,kind:"sun",description:"맑음"});
  globalThis.fetch=async()=>Response.json({routes:[{result_code:0,summary:{duration:600,distance:2500},sections:[{roads:[{vertexes:[127,37,127.1,37.1]}]}]}]});
  response=await handleAPI(req("/api/directions?origin=127,37&destination=127.1,37.1"),{KAKAO_MOBILITY_REST_KEY:"test-only"});
  assert.deepEqual(await response.json(),{points:[[37,127],[37.1,127.1]],minutes:10,km:"2.5",demo:false});
  globalThis.fetch=async()=>Response.json({routes:[{result_code:104}]});
  assert.equal((await handleAPI(req("/api/directions?origin=127,37&destination=127.1,37.1"),{KAKAO_MOBILITY_REST_KEY:"test-only"})).status,422);
  globalThis.fetch=async()=>{throw Error("network");};
  assert.equal((await handleAPI(req("/api/weather?lat=37&lng=127"),{OPENWEATHER_API_KEY:"test-only"})).status,502);
} finally{globalThis.fetch=originalFetch;}
for(const path of ["/","/styles.css","/js/app.js","/js/data.js","/js/maps.js","/vendor/axios.min.js","/favicon.svg"])assert.equal((await worker.fetch(req(path),{})).status,200);
for(const path of ["/.env","/.git/config","/api.mjs","/README.md","/constructor","/toString"])assert.equal((await worker.fetch(req(path),{})).status,404);
const html=await (await worker.fetch(req("/"),{})).text();
assert(!html.includes("/_next/")&&!html.includes("react-dom")&&!html.includes("type=\"module\""));
const pkg=JSON.parse(await readFile(new URL("../package.json",import.meta.url),"utf8"));assert.equal(Object.keys(pkg.dependencies||{}).length,0);
console.log("PASS: API validation, missing keys, fixture response normalization, upstream failures, Worker assets, secret-file isolation, zero framework dependencies.");

