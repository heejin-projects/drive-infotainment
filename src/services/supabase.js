import {createClient} from '@supabase/supabase-js';
import {supabaseConfig} from '../config/supabase-config.js';
let client;
export function getClient(){
  if(!supabaseConfig.url || !supabaseConfig.key)throw new Error('.env에 VITE_SUPABASE_URL과 VITE_SUPABASE_PUBLISHABLE_KEY를 입력해 주세요.');
  return client ||= createClient(supabaseConfig.url,supabaseConfig.key);
}
export function checked(result){if(result.error)throw result.error;return result.data;}
export async function readAll(query){
  const rows=[];
  for(let offset=0;;offset+=1000){const page=checked(await query().range(offset,offset+999));rows.push(...page);if(page.length<1000)return rows;}
}
// Refresh on reconnect and periodically to recover missed events.
export function watchTable(client,table,read,next,fail=()=>{},filter){
  let closed=false,running=false,dirty=false;
  async function refresh(){if(closed)return;if(running){dirty=true;return;}running=true;try{const data=await read();if(!closed)next(data);}catch(e){if(!closed)fail(e);}finally{running=false;if(dirty){dirty=false;refresh();}}}
  const channel=client.channel(`${table}:${crypto.randomUUID()}`).on('postgres_changes',{event:'*',schema:'public',table,...(filter?{filter}:{})},refresh).subscribe(status=>{if(status==='SUBSCRIBED')refresh();});
  refresh();const timer=setInterval(refresh,30000);
  return ()=>{closed=true;clearInterval(timer);client.removeChannel(channel);};
}
