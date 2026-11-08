import {config,headers} from './supabase.mjs';
export async function authorizeChat(request,env){
 const token=request.headers.get('authorization')?.match(/^Bearer ([^\s]+)$/)?.[1];
 if(!token||token.length>10000)return {status:401,error:'챗봇은 회원 로그인 후 이용할 수 있습니다.'};
 const {url,key}=config(env);if(!url||!key)return {status:503,error:'Supabase 설정을 확인해 주세요.'};
 try{
  const options={headers:headers(request,env),redirect:'error',signal:AbortSignal.timeout(10000)};
  const response=await fetch(url+'/auth/v1/user',options);
  if(!response.ok)return {status:response.status>=500?503:401,error:'인증을 확인하지 못했습니다. 다시 로그인해 주세요.'};
  const user=await response.json();if(!user.id||user.is_anonymous)return {status:403,error:'회원 로그인이 필요합니다.'};
  const profile=await fetch(url+'/rest/v1/profiles?select=role&uid=eq.'+encodeURIComponent(user.id),{...options,signal:AbortSignal.timeout(10000)});
  if(!profile.ok)return {status:403,error:'회원 프로필 권한을 확인해 주세요.'};
  const role=(await profile.json())[0]?.role;
  return ['user','admin','superadmin'].includes(role)?{uid:user.id,role}:{status:403,error:'챗봇 사용 권한이 없습니다.'};
 }catch{return {status:503,error:'인증 서버에 연결하지 못했습니다.'};}
}
