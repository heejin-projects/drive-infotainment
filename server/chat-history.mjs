import {config,headers} from './supabase.mjs';
export function chatHistory(request,uid,env){
 const base=config(env).url+'/rest/v1/chat_turns';
 const query=id=>new URLSearchParams({owner_id:'eq.'+uid,id:'eq.'+id});
 const options={headers:headers(request,env),redirect:'error'};
 return {
  async read(id){const response=await fetch(base+'?'+query(id),{...options,signal:AbortSignal.timeout(10000)});if(!response.ok)throw new Error('저장된 질문을 확인하지 못했습니다.');const row=(await response.json())[0];if(!row)throw new Error('저장된 질문이 없습니다.');return {...row,updatedAt:Date.parse(row.updatedAt)};},
  async update(id,version,values){const params=query(id);params.set('version','eq.'+version);const response=await fetch(base+'?'+params,{...options,method:'PATCH',headers:{...options.headers,Prefer:'return=representation'},signal:AbortSignal.timeout(10000),body:JSON.stringify(values)});if(!response.ok)throw new Error('대화 저장에 실패했습니다.');const rows=await response.json();if(rows.length!==1)throw new Error('다른 창에서 처리 중입니다. 잠시 후 다시 시도해 주세요.');return rows[0].version;}
 };
}
