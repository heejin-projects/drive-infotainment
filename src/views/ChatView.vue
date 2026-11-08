<script setup>
import {ref,computed,onMounted,onBeforeUnmount,watch,nextTick} from 'vue';import axios from 'axios';import D from '../services/index.js';import {member,state} from '../stores/drive.js';import {useLogs} from '../stores/useLogs.js';import {summarize} from '../models/chat-summary.js';
import DriverSelect from '../components/DriverSelect.vue';
const {rows,ready:logsReady,status:logStatus,connect}=useLogs();
const draft=ref(''),driver=ref(''),busy=ref(false),notice=ref(''),tts=ref(true),listening=ref(false),historyReady=ref(false),turns=ref([]),localMessage=ref(null),errors=ref({}),now=ref(Date.now()),list=ref(null),input=ref(null);
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition,speech=window.speechSynthesis;
const users=computed(()=>[...new Set([...rows.value.map(r=>r.user),driver.value].filter(Boolean))].sort());
const canViewAll=computed(()=>['admin','superadmin'].includes(state.account.role));
const effectiveDriver=computed(()=>canViewAll.value?driver.value:state.account.uid);
const analysisRows=computed(()=>effectiveDriver.value?rows.value.filter(row=>row.user===effectiveDriver.value):rows.value);
const memberEmails=ref({});
const driverLabels=computed(()=>Object.fromEntries(users.value.map((uid,index)=>[uid,memberEmails.value[uid]||(uid===state.account.uid?state.account.email:'')||`이메일 확인 불가 · 운전자 ${index+1}`])));
watch(()=>[state.account.uid,state.account.role],async(_,__,onCleanup)=>{
 let active=true,unsubscribe;onCleanup(()=>{active=false;unsubscribe?.();});memberEmails.value={};
 if(!canViewAll.value)return;
 try{const stopMembers=await D.account.members(result=>{
  if(!active)return;memberEmails.value=result.error?{}:Object.fromEntries(result.rows.map(person=>[person.uid,person.email||'']));
 });if(active)unsubscribe=stopMembers;else stopMembers();}catch{if(active)memberEmails.value={};}
},{immediate:true});
let alive=true,store,stop,clock,historyTimer,controller,recognition;
const stamp=value=>value?.toMillis?.()||Date.parse(value)||Date.now();
const messages=computed(()=>{
 const result=[];
 for(const turn of turns.value){const stale=['queued','pending'].includes(turn.status)&&now.value-stamp(turn.updatedAt)>90000,failed=turn.status==='failed'||stale||!!errors.value[turn.id];
  result.push({turnId:turn.id,role:'user',content:turn.question,driver:turn.driver,time:stamp(turn.createdAt),failed:turn.status!=='complete'&&failed,error:errors.value[turn.id]||turn.error||(stale?'답변 생성이 중단되었습니다. 다시 보내기를 눌러 주세요.':''),pending:!failed&&['queued','pending'].includes(turn.status)});
  if(turn.answer)result.push({turnId:turn.id,role:'assistant',content:turn.answer,time:stamp(turn.updatedAt)});
 }
 if(localMessage.value&&!turns.value.some(t=>t.id===localMessage.value.turnId))result.push(localMessage.value);
 return result.sort((a,b)=>a.time-b.time||a.turnId.localeCompare(b.turnId)||(a.role===b.role?0:a.role==='user'?-1:1));
});
watch([messages,busy],async()=>{await nextTick();if(list.value)list.value.scrollTop=list.value.scrollHeight;});
const time=ms=>new Date(ms).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
function say(text){if(!tts.value||!speech||!alive)return;speech.cancel();const utterance=new SpeechSynthesisUtterance(text);utterance.lang='ko-KR';utterance.rate=1;const voice=speech.getVoices().find(v=>v.lang.startsWith('ko'));if(voice)utterance.voice=voice;speech.speak(utterance);}
function stopRecognition(){if(recognition){recognition.onresult=recognition.onerror=recognition.onend=null;recognition.abort();recognition=null;}listening.value=false;}
function listen(){
 if(listening.value){stopRecognition();notice.value='입력된 내용을 확인하고 전송하세요.';return;}if(!Recognition)return;speech?.cancel();
 const r=new Recognition();recognition=r;r.lang='ko-KR';r.interimResults=true;r.continuous=true;const prefix=draft.value.trim();
 r.onresult=e=>{let text='';for(let i=0;i<e.results.length;i++)text+=e.results[i][0].transcript;draft.value=(prefix+(prefix?' ':'')+text).slice(0,2000);};
 r.onerror=e=>notice.value=({'not-allowed':'마이크 권한을 허용해 주세요.','no-speech':'음성을 감지하지 못했습니다.','audio-capture':'마이크를 찾을 수 없습니다.',network:'음성 인식 연결에 실패했습니다.'}[e.error]||'음성 입력에 실패했습니다.');
 r.onend=()=>{if(recognition===r){recognition=null;listening.value=false;}};
 try{r.start();listening.value=true;notice.value='듣고 있어요… 마이크를 다시 누르면 멈춥니다.';}catch{stopRecognition();notice.value='음성 입력을 시작하지 못했습니다.';}
}
function context(target){const result=[];let length=0;const end=messages.value.findIndex(m=>m.turnId===target.turnId&&m.role==='user');for(const message of messages.value.slice(0,end+1).reverse()){if(message.failed&&message.turnId!==target.turnId)continue;if(result.length>=30||length+message.content.length>45000)break;result.unshift({role:message.role,content:message.content});length+=message.content.length;}while(result.length&&result[0].role!=='user')result.shift();return result;}
async function send(retry){
 if(busy.value||listening.value||!historyReady.value||!member.value)return;
 const content=retry?.content||draft.value.trim();if(!content)return;speech?.cancel();busy.value=true;notice.value='';
 const message=retry||{turnId:crypto.randomUUID(),role:'user',content,time:Date.now(),driver:effectiveDriver.value};
 if(!retry){localMessage.value=message;draft.value='';}else driver.value=message.driver||'';
 delete errors.value[message.turnId];
 try{
  await Promise.race([store.begin(message),new Promise((_,reject)=>setTimeout(()=>reject(new Error('대화 저장 응답이 지연되고 있습니다. 다시 시도해 주세요.')),15000))]);if(!alive)return;
  const token=await D.account.token();if(!alive)return;controller=new AbortController();
  const {data}=await axios.post('/api/chat',{turnId:message.turnId,messages:context(message),summary:summarize(rows.value,effectiveDriver.value,logsReady.value?'ready':'error')},{headers:{Authorization:'Bearer '+token},timeout:55000,signal:controller.signal});
  if(!alive)return;if(typeof data.reply!=='string'||!data.reply.trim())throw new Error('답변을 받지 못했습니다.');say(data.reply);
 }catch(e){if(alive){const error=e.response?.data?.error||e.message||'답변 처리에 실패했습니다.';errors.value[message.turnId]=error;if(localMessage.value?.turnId===message.turnId)localMessage.value={...message,failed:true,error};notice.value=error;}}
 finally{if(alive){busy.value=false;controller=null;nextTick(()=>input.value?.focus());}}
}
onMounted(async()=>{
 clock=setInterval(()=>now.value=Date.now(),5000);historyTimer=setTimeout(()=>{if(alive&&!historyReady.value)notice.value='대화 기록 연결이 지연되고 있습니다. 챗봇 화면을 다시 열어 주세요.';},15000);
 axios.get('/api/chat',{timeout:8000}).then(({data})=>{if(alive&&!data.configured)notice.value='.env에 GEMINI_API_KEY를 입력하고 서버를 재시작해 주세요.';}).catch(()=>{if(alive)notice.value='AI 서버에 연결하지 못했습니다.';});
 try{store=await D.chatStore.open();if(!alive)return;stop=store.subscribe(value=>{if(!alive)return;turns.value=value;if(!historyReady.value){const latest=[...value].sort((a,b)=>stamp(b.createdAt)-stamp(a.createdAt))[0];if(latest)driver.value=latest.driver||'';}historyReady.value=true;clearTimeout(historyTimer);},e=>{if(alive){historyReady.value=false;notice.value='대화 기록 연결 실패: '+D.account.errorText(e);}});}catch(e){if(alive)notice.value=D.account.errorText(e);}
});
onBeforeUnmount(()=>{alive=false;stop?.();clearInterval(clock);clearTimeout(historyTimer);controller?.abort();stopRecognition();speech?.cancel();});
</script>
<template><section class="chat-page" aria-label="AI 챗봇"><header class="chat-heading"><div><span class="eyebrow">YOUR DRIVING COMPANION</span><h1>AI 챗봇</h1></div><div class="chat-voice-actions"><button class="chat-tts" :disabled="!speech" :aria-pressed="tts" @click="tts=!tts;if(!tts)speech?.cancel()">읽어주기 {{tts?'켜짐':'꺼짐'}}</button><button class="chat-stop" :disabled="!speech" @click="speech?.cancel()">읽기 중지</button></div></header><div class="chat-data"><DriverSelect v-if="canViewAll" v-model="driver" :users="users" :labels="driverLabels" :disabled="busy"/><span v-if="logsReady||logStatus" class="chat-data-status" role="status">{{logsReady?`${analysisRows.length}건의 주행 기록`:logStatus}}</span><button class="chat-refresh" :disabled="busy" @click="connect">새로고침</button></div><div ref="list" class="chat-messages" role="log" aria-label="대화 내역" aria-live="polite" aria-relevant="additions text" tabindex="0"><div v-if="!messages.length" class="chat-welcome"><span class="chat-welcome-icon">✦</span><h2>오늘의 운전을 이야기해 볼까요?</h2><p>주행 습관부터 차량 점검까지, 궁금한 점을 물어보세요.</p></div><article v-for="message in messages" :key="message.turnId+message.role" class="chat-message" :class="message.role"><span class="chat-avatar">{{message.role==='user'?'나':'AI'}}</span><div class="chat-message-content"><p class="chat-bubble">{{message.content}}</p><time :datetime="new Date(message.time).toISOString()">{{time(message.time)}}</time><template v-if="message.failed"><p class="chat-message-error">{{message.error}}</p><button class="chat-retry" :disabled="busy||!historyReady" @click="send(message)">다시 보내기</button></template><p v-if="message.pending&&!busy" class="chat-message-error">답변을 기다리는 중…</p></div></article><div v-if="busy" class="chat-waiting" role="status">AI가 주행 기록을 살펴보고 있어요</div></div><div class="chat-suggestions"><button v-for="text in ['내 운전 습관을 분석해 줘','점검이 필요한 부분이 있어?','안전 운전을 위한 조언을 해 줘']" :key="text" :disabled="busy||!historyReady" @click="draft=text;send()">{{text}}</button></div><div class="chat-feedback" role="status">{{notice||(!Recognition?'이 브라우저는 음성 입력을 지원하지 않습니다.':'')}}</div><form class="chat-composer" @submit.prevent="send()"><button class="chat-mic" type="button" :disabled="busy||!Recognition" :class="{listening}" :aria-pressed="listening" :aria-label="listening?'음성 입력 중지':'음성 입력 시작'" @click="listen">🎙</button><label class="sr-only" for="chat-input">메시지</label><textarea id="chat-input" ref="input" v-model="draft" class="chat-input" rows="1" maxlength="2000" :disabled="busy||!historyReady" placeholder="궁금한 내용을 입력하세요…" @keydown="e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();send();}}"></textarea><button class="chat-send" type="submit" :disabled="busy||listening||!historyReady||!draft.trim()">전송 ↑</button></form></section></template>
