import test from 'node:test';
import assert from 'node:assert/strict';
import {handleChat} from '../server/chat-api.mjs';
const json=body=>Response.json(body);
const config={VITE_SUPABASE_URL:'https://test.supabase.co',VITE_SUPABASE_PUBLISHABLE_KEY:'public-test'};
const request=()=>new Request('http://localhost/api/chat',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer supabase-test'},body:JSON.stringify({turnId:'12345678-1234-1234-1234-123456789abc',messages:[{role:'user',content:'운전 분석'}],summary:{records:1}})});
function mockNetwork(t,upstream){
 const calls=[],updates=[];
 t.mock.method(globalThis,'fetch',async(url,options={})=>{
  calls.push({url,options});
  if(url.endsWith('/auth/v1/user'))return json({id:'alice',is_anonymous:false});
  if(url.includes('/rest/v1/profiles?'))return json([{role:'user'}]);
  if(url.includes('/rest/v1/chat_turns?')){
   assert.equal(options.headers.apikey,'public-test');assert.equal(options.headers.Authorization,'Bearer supabase-test');
   if(options.method==='PATCH'){assert.ok(url.includes('version=eq.'));updates.push(JSON.parse(options.body));return json([{version:2}]);}
   return json([{version:1,question:'운전 분석',answer:'',driver:'alice',status:'queued',updatedAt:'2026-01-01T00:00:00Z'}]);
  }
  assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent');return upstream(options);
 });
 return {calls,updates};
}
test('Gemini native request uses only Gemini key and saves text parts',async t=>{
 const {updates}=mockNetwork(t,options=>{
  assert.equal(options.headers['x-goog-api-key'],'gemini-test');assert.equal(options.headers.Authorization,undefined);
  const body=JSON.parse(options.body);assert.ok(body.systemInstruction.parts[0].text);assert.equal(body.generationConfig.maxOutputTokens,4096);
  assert.equal(body.contents[0].role,'user');assert.match(body.contents[0].parts[0].text,/운전 분석/);
  return json({candidates:[{finishReason:'STOP',content:{parts:[{text:'hidden',thought:true},{text:'분석 '},{text:'결과'}]}}]});
 });
 const response=await handleChat(request(),{...config,GEMINI_API_KEY:'gemini-test',OPENAI_API_KEY:'must-not-use'});
 assert.equal(response.status,200);assert.equal((await response.json()).reply,'분석 결과');
 assert.equal(updates.at(-1).status,'complete');
});
test('missing Gemini key never falls back to OpenAI or GMS',async t=>{
 const {calls}=mockNetwork(t,()=>assert.fail('Must not call Gemini'));
 const response=await handleChat(request(),{...config,GMS_API_KEY:'legacy',OPENAI_API_KEY:'legacy'});
 assert.equal(response.status,503);assert.match((await response.json()).error,/GEMINI_API_KEY/);
 assert.ok(calls.every(call=>!call.url.startsWith('https://generativelanguage.googleapis.com/')));
});
for(const [status,expected] of [[429,/사용 한도/],[403,/키 또는 사용 권한/],[404,/GEMINI_MODEL/],[503,/서버 응답/],[500,/내부 서버 오류/],[504,/응답 시간이/],[402,/Free tier/]])test('Gemini HTTP error '+status,async t=>{
 const {updates}=mockNetwork(t,()=>Response.json({error:{code:status,message:'private provider detail'}},{status}));
 const response=await handleChat(request(),{...config,GEMINI_API_KEY:'gemini-test'});const body=await response.json();
 assert.equal(response.status,status===429?429:502);assert.match(body.error,expected);assert.ok(body.error.includes('HTTP '+status));assert.ok(!body.error.includes('private provider detail'));
 assert.equal(updates.at(-1).status,'failed');
});
for(const reason of ['SAFETY','MAX_TOKENS'])test('Gemini incomplete reply '+reason,async t=>{
 mockNetwork(t,()=>json({candidates:[{finishReason:reason,content:{parts:[{text:'partial'}]}}]}));
 const response=await handleChat(request(),{...config,GEMINI_API_KEY:'gemini-test'});
 assert.equal(response.status,502);assert.ok((await response.json()).error);
});
test('configuration endpoint exposes no credentials',async()=>{
 const response=await handleChat(new Request('http://localhost/api/chat'),{...config,GEMINI_API_KEY:'gemini-test',GEMINI_MODEL:' gemini-3.8-flash '});
 assert.deepEqual(await response.json(),{configured:true,model:'gemini-3.8-flash'});
});
