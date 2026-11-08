import {ref,onMounted,onBeforeUnmount} from 'vue';
import D from '../services/index.js';
import M from '../models/analytics.js';
export function useLogs(includeRaw=false){
 const rows=ref([]),rawCount=ref(0),status=ref(''),ready=ref(false),connectionFailed=ref(false),store=ref(null);
 let alive=true,version=0,stop,timer;
 async function connect(){
  connectionFailed.value=false;const id=++version;stop?.();clearTimeout(timer);ready.value=false;rows.value=[];rawCount.value=0;status.value='';
  const account=D.account.current;
  const driverUid=['admin','superadmin'].includes(account.role)?null:account.uid;
  if(!['user','admin','superadmin'].includes(account.role)){status.value='내 로그를 보려면 회원으로 로그인해 주세요.';return;}
  timer=setTimeout(()=>{if(alive&&id===version)status.value='연결이 지연되고 있습니다. Supabase 설정과 네트워크를 확인하세요.';},15000);
  try{
   const next=await D.logStore.open();if(!alive||id!==version){next.close();return;}store.value=next;
   const fail=error=>{if(alive&&id===version){clearTimeout(timer);ready.value=false;rows.value=[];connectionFailed.value=true;status.value='연결 실패 · '+D.account.errorText(error);}};
   const receive=data=>{if(!alive||id!==version)return;if(data.error){fail(data.error);return;}clearTimeout(timer);rows.value=data.rows.map(M.normalize).filter(row=>!driverUid||row.user===driverUid);rawCount.value=data.rawCount||0;ready.value=true;connectionFailed.value=false;status.value=data.cached?'캐시 데이터 · 서버 연결 확인 중 (최신 기록이 아닐 수 있습니다)':'실시간 연결 · '+new Date().toLocaleTimeString('ko-KR',{timeZone:'Asia/Seoul'})+' 갱신';};
   stop=includeRaw?next.subscribe(receive):next.subscribeClean(receive,fail);
  }catch(error){if(alive&&id===version){clearTimeout(timer);status.value='연결 실패 · '+D.account.errorText(error);}}
 }
 onMounted(connect);onBeforeUnmount(()=>{alive=false;version++;clearTimeout(timer);stop?.();store.value?.close();});
 return {rows,rawCount,status,ready,connectionFailed,store,connect};
}
