import Drive from './registry.js';
import {checked,readAll,watchTable} from './supabase.js';
async function open(){
 if(!Drive.account.member())throw new Error('회원 로그인이 필요합니다.');
 const {supabase:c,ownerId}=await Drive.account.client();
 if(ownerId!==Drive.account.current.uid)throw new Error('로그인한 사용자만 조회할 수 있습니다.');
 return {uid:ownerId,
  subscribe(next,fail){return watchTable(c,'chat_turns',()=>readAll(()=>c.from('chat_turns').select('*').eq('owner_id',ownerId).order('id')),next,fail,`owner_id=eq.${ownerId}`);},
  async begin(message){checked(await c.from('chat_turns').upsert({id:message.turnId,owner_id:ownerId,question:message.content,driver:message.driver||''},{onConflict:'owner_id,id',ignoreDuplicates:true}));}
 };
}
Drive.chatStore={open};
