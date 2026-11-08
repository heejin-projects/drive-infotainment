import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
globalThis.LogParser=createRequire(import.meta.url)('../shared/log-parser.cjs');
const {default:M}=await import('../src/models/analytics.js');
const row=(time,metrics={},extra={})=>({timestamp:Date.parse(time),metrics,user:'a',level:'INFO',...extra});
test('KST inclusive dates, combined user/level filters and reversed range',()=>{
  const rows=[row('2026-01-01T14:59:59Z'),row('2026-01-01T15:00:00Z',{}, {user:'b',level:'WARNING'}),row('2026-01-02T15:00:00Z'),{timestamp:null}];
  assert.equal(M.filter(rows,{start:'2026-01-02',end:'2026-01-02',user:'b',level:'WARN'}).length,1);
  assert.equal(M.filter(rows,{start:'2026-01-03',end:'2026-01-02'}).length,0);
  assert.equal(M.filter(rows,{end:'2026-01-02'}).length,2);
});
test('missing, numeric strings, NaN, negative speed are excluded; zero and deceleration are valid',()=>{
  const rows=[{metrics:{speed:0,acceleration:-2}},{metrics:{speed:100}},{metrics:{speed:null}},{metrics:{speed:'200'}},{metrics:{speed:NaN}},{metrics:{speed:-1}}];
  assert.deepEqual(M.stats(rows,'speed'),{count:2,excluded:4,average:50,max:100});
  assert.equal(M.stats(rows,'acceleration').average,-2);
  assert.equal(M.stats([],'speed').average,null);
});
test('thresholds are strictly greater, independent from level and count each record once',()=>{
  const rows=[{metrics:{speed:120,engineTemperature:110,acceleration:-3}},{metrics:{speed:121,engineTemperature:111,acceleration:-3.1}}];
  assert.deepEqual(M.anomalies(rows[0]),[]);
  assert.equal(M.analyze(rows).alerts.length,1);
  assert.equal(M.anomalies(rows[1]).length,3);
});
test('buckets preserve peaks, average signed acceleration, omit untimed samples from charts only',()=>{
  const rows=[row('2026-01-01T00:00:00Z',{speed:150,acceleration:-2}),row('2026-01-01T00:00:00Z',{speed:50,acceleration:4}),{timestamp:null,metrics:{speed:200}}];
  const result=M.analyze(rows);
  assert.equal(result.series[0].speed,150);assert.equal(result.series[0].acceleration,1);
  assert.equal(result.summary.speed.max,200);assert.equal(result.untimed,1);
  const many=Array.from({length:10000},(_,i)=>({timestamp:i*1000,metrics:{speed:i}}));
  assert.ok(M.analyze(many).series.length<=120);
});
test('raw log fallback, WARN alias, timestamp object and supplied 1000-line data',()=>{
  const raw='2026-01-01 09:00:00 | user_a | WARN | Speed=80 Accel=-2 EngTemp=100';
  const parsed=M.normalize({raw});assert.equal(parsed.level,'WARNING');assert.equal(parsed.metrics.speed,80);
  assert.equal(M.normalize({timestamp:{toMillis:()=>10},metrics:{speed:0}}).timestamp,10);
  const rows=LogParser.lines(readFileSync(new URL('./fixtures/vehicle_logs_1000_with_missing.txt',import.meta.url),'utf8')).map(x=>M.normalize({raw:x.log}));
  assert.equal(rows.length,1000);assert.ok(M.analyze(rows).summary.speed.count>0);assert.ok(M.analyze(rows).series.length<=120);
});
