import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../src/services/log-store.js',import.meta.url),'utf8').replace(/^import .*;$/gm,'');
function setup(role,ownerId='alice'){
 const queries=[];
 const c={from(table){const q={table,conditions:[],select(){return q;},order(){return q;},eq(field,value){q.conditions.push({field,value});return q;},then(resolve){queries.push(q);return Promise.resolve({data:[],count:0}).then(resolve);}};return q;}};
 const Drive={account:{current:{uid:'alice',role},client:async()=>({supabase:c,ownerId})}};
 vm.runInNewContext(source,{Drive,LogParser:{},checked:r=>r.data,readAll:async query=>(await query()).data,watchTable:(_c,_t,read,next)=>{read().then(next);return ()=>{};}});
 return {Drive,queries};
}
test('ordinary member filters by driver UID',async()=>{const {Drive,queries}=setup('user');const store=await Drive.logStore.open();await store.readClean();assert.equal(queries[0].table,'telematics_logs');assert.equal(queries[0].conditions[0].field,'driver_uid');assert.equal(queries[0].conditions[0].value,'alice');});
for(const role of ['admin','superadmin'])test(role+' reads all logs',async()=>{const {Drive,queries}=setup(role);const store=await Drive.logStore.open();await store.readClean();assert.equal(queries[0].conditions.length,0);});
test('guest and stale identities cannot open store',async()=>{await assert.rejects(setup('default').Drive.logStore.open(),/회원 로그인/);await assert.rejects(setup('user','bob').Drive.logStore.open(),/로그인한 사용자/);await assert.rejects(setup('admin','bob').Drive.logStore.open(),/로그인한 사용자/);});
