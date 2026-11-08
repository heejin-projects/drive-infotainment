<script setup>
import {ref,reactive,computed,watch,onBeforeUnmount} from 'vue';import axios from 'axios';import LogParser from '../../shared/log-parser.cjs';import {state} from '../stores/drive.js';import D from '../services/index.js';import {useLogs} from '../stores/useLogs.js';import M from '../models/analytics.js';import LogAnalytics from '../components/LogAnalytics.vue';
const {rows,status,ready,connectionFailed,store,connect}=useLogs(true);const filters=reactive({start:'',end:'',level:'',user:'',keyword:''});
const fileInput=ref(null),busy=ref(false),progress=ref(0),total=ref(0),message=ref('');let alive=true;onBeforeUnmount(()=>alive=false);
const filtered=computed(()=>M.filter(rows.value,filters).filter(r=>!filters.keyword||(r.message||'').toLowerCase().includes(filters.keyword.toLowerCase())).sort((a,b)=>(b.timestamp??-Infinity)-(a.timestamp??-Infinity)||String(a.id).localeCompare(String(b.id))));
const canViewAll=computed(()=>['admin','superadmin'].includes(state.account.role));
const memberEmails=ref({}),emailStatus=ref('');
watch(()=>[state.account.uid,state.account.role],async(_,__,onCleanup)=>{
 let active=true,stop;onCleanup(()=>{active=false;stop?.();});memberEmails.value={};emailStatus.value='';
 if(!canViewAll.value)return;
 try{
  const unsubscribe=await D.account.members(result=>{
   if(!active)return;
   if(result.error){memberEmails.value={};emailStatus.value='이메일을 불러오지 못해 사용자 ID로 표시합니다.';return;}
   memberEmails.value=Object.fromEntries(result.rows.map(person=>[person.uid,person.email||'']));emailStatus.value='';
  });
  if(active)stop=unsubscribe;else unsubscribe();
 }catch{if(active)emailStatus.value='이메일을 불러오지 못해 사용자 ID로 표시합니다.';}
},{immediate:true});
const userEmails=computed(()=>({...memberEmails.value,...(state.account.email?{[state.account.uid]:state.account.email}:{})}));
const userLabel=uid=>userEmails.value[uid]||uid||'사용자 누락';
const users=computed(()=>[...new Set(rows.value.map(row=>row.user).filter(Boolean))].sort());
const levelOrder=['DEBUG','INFO','WARNING','ERROR','CRITICAL','UNKNOWN'];
const levels=computed(()=>[...new Set(rows.value.map(row=>row.level).filter(Boolean))].sort((a,b)=>(levelOrder.indexOf(a)<0?99:levelOrder.indexOf(a))-(levelOrder.indexOf(b)<0?99:levelOrder.indexOf(b))||a.localeCompare(b)));
watch(levels,values=>{if(filters.level&&!values.includes(filters.level))filters.level='';});
const alerts=computed(()=>rows.value.filter(r=>['ERROR','CRITICAL'].includes(r.level)).length);const missing=computed(()=>rows.value.filter(r=>r.issues?.length).length);
function reset(){Object.assign(filters,{start:'',end:'',level:'',user:'',keyword:''});}
async function upload(text,filename){
 if(busy.value||!ready.value)return;busy.value=true;progress.value=0;total.value=0;let cleaning=false;
 try{
  const lines=LogParser.lines(text);total.value=lines.length;if(!lines.length)throw new Error('비어 있는 파일입니다.');
  if(lines.some(x=>new TextEncoder().encode(x.log).length>100000))throw new Error('한 행은 100KB 이하여야 합니다.');
  // Preserve existing sample upload IDs after renaming the file.
  const identityFilename=filename==='vehicle_logs_1000_supabase_uids.txt'?'vehicle_logs_1000_firebase_uids.txt':filename;
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(identityFilename+'\n'+text)),batchId=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
  for(let i=0;i<lines.length;i+=100){await store.value.write(lines.slice(i,i+100).map(x=>({...x,id:batchId+'_'+x.lineNumber,batchId,filename})));progress.value+=Math.min(100,lines.length-i);message.value=`${filename} · 원본 저장 ${progress.value}/${total.value}행`;}
  cleaning=true;let cursor=null;do{message.value='원본 저장 완료 · 자동 정제 확인 중…';const result=await store.value.repair(cursor);cursor=result.nextCursor;}while(cursor);
  message.value=`${filename} · ${total.value}행 업로드 및 정제 완료`;
 }catch(e){message.value=(cleaning?'원본 저장 완료 · 정제 확인 실패: ':`저장 확인 ${progress.value}/${total.value}행 · `)+e.message+' 같은 파일로 중복 없이 재시도할 수 있습니다.';}
 finally{busy.value=false;if(alive&&fileInput.value)fileInput.value.value='';}
}
async function file(event){try{const selected=event.target.files[0];if(selected)await upload(await selected.text(),selected.name);}catch(e){message.value=e.message;}}
async function sample(){try{const {data}=await axios.get('/samples/vehicle_logs_1000_supabase_uids.txt',{responseType:'text',timeout:10000});await upload(data,'vehicle_logs_1000_supabase_uids.txt');}catch(e){message.value='예제를 읽지 못했습니다. '+e.message;}}
</script>
<template><section class="log-content"><div class="log-heading"><div><span class="eyebrow">DRIVING INSIGHTS</span><h1>로그</h1></div><div class="log-upload-actions"><button class="log-sample" :disabled="busy||!ready" @click="sample">1,000행 예제</button><button class="log-upload" :disabled="busy||!ready" @click="fileInput.click()">＋ 로그 업로드</button><input ref="fileInput" type="file" accept=".txt,.log,text/plain" hidden @change="file"></div></div><div class="log-overview" :aria-label="canViewAll?'전체 기록 현황':'내 기록 현황'"><div><span>{{canViewAll?'전체 로그':'내 로그'}}</span><strong>{{rows.length.toLocaleString()}}</strong></div><div><span>오류 등급</span><strong>{{alerts}}</strong></div><div><span>확인이 필요한 기록</span><strong>{{missing}}</strong></div></div>
<div class="log-section-heading"><div><span class="section-index">01</span><h2 id="log-filter-heading">조회 조건</h2></div></div><section class="log-filter-panel" aria-labelledby="log-filter-heading"><form class="log-filters" @submit.prevent><label>시작일<input id="log-start" v-model="filters.start" type="date"></label><label>종료일<input id="log-end" v-model="filters.end" type="date"></label><label>로그 등급<select id="log-level" v-model="filters.level"><option value="">모든 등급</option><option v-for="level in levels" :key="level">{{level}}</option></select></label><label v-if="canViewAll">사용자 이메일<select id="log-user" v-model="filters.user"><option value="">전체 사용자</option><option v-for="user in users" :key="user" :value="user">{{userLabel(user)}}</option></select></label><label class="log-keyword">메시지 검색<input id="log-keyword" v-model="filters.keyword" type="search" placeholder="예: Collision, Speed=80"></label><button type="button" class="log-reset" @click="reset">초기화</button></form><p v-if="filters.start&&filters.end&&filters.start>filters.end" class="log-filter-error" role="alert">{{filters.start&&filters.end&&filters.start>filters.end?'시작일은 종료일보다 늦을 수 없습니다.':''}}</p></section><div v-if="(!ready&&status)||message||busy||connectionFailed" class="log-feedback"><p v-if="!ready&&status" class="log-status" :class="{connected:ready}" role="status"><i aria-hidden="true"></i>{{status}}</p><p v-if="message" class="log-upload-message" role="status">{{message}}</p><progress v-if="busy" class="log-progress" :value="progress" :max="total||1" aria-label="로그 업로드 진행률"></progress><button v-if="connectionFailed" class="analytics-retry" :disabled="busy" @click="connect">다시 연결</button></div><p v-if="emailStatus" class="log-feedback" role="status">{{emailStatus}}</p><LogAnalytics :show-user="canViewAll" :user-emails="userEmails" :rows="filtered" :total="rows.length" :pending="false"/></section></template>
