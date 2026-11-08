import Drive from './registry.js';
import {getClient,checked,readAll,watchTable} from './supabase.js';
const DEFAULT={uid:'default',nickname:'SSAFY',role:'default',email:'',canChangePassword:false,photoURL:'',background:'night',backgroundURL:''};
let current={...DEFAULT},started,stopProfile,version=0;
const listeners=new Set();
const emit=()=>listeners.forEach(fn=>fn({...current}));
const errorText=e=>({invalid_credentials:'이메일 또는 비밀번호가 올바르지 않습니다.',email_not_confirmed:'이메일 인증을 완료한 뒤 로그인해 주세요.',user_already_exists:'이미 가입된 이메일입니다.',weak_password:'비밀번호 정책을 확인해 주세요.',over_request_rate_limit:'요청이 많습니다. 잠시 후 다시 시도해 주세요.'}[e?.code]||e?.message||'요청을 처리하지 못했습니다.');
const validEmail=value=>/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(String(value).trim())&&String(value).length<=254;
const member=()=>['user','admin','superadmin'].includes(current.role);
const knownKey=()=> 'aura-supabase-profiles:'+getClient().supabaseUrl;
function known(){try{const rows=JSON.parse(localStorage.getItem(knownKey())||'[]');return Array.isArray(rows)?rows.filter(p=>p&&typeof p.uid==='string'&&typeof p.nickname==='string'):[];}catch{return [];}}
function remember(){try{localStorage.setItem(knownKey(),JSON.stringify([...known().filter(p=>p.uid!==current.uid),{uid:current.uid,nickname:current.nickname,photoURL:current.photoURL,loginProvider:current.canChangePassword?'password':'google.com'}]));}catch{}}
async function watch(user){
 // A refreshed access token must not temporarily demote a signed-in member.
 if(user?.id===current.uid&&member()&&stopProfile)return;
 stopProfile?.();stopProfile=null;const id=++version;
 if(!user){current={...DEFAULT};emit();return;}
 const expected=sessionStorage.getItem('aura-oauth-expected');sessionStorage.removeItem('aura-oauth-expected');
 if(expected&&user.id!==expected){await getClient().auth.signOut();current={...DEFAULT,error:'선택한 프로필의 계정으로 로그인해 주세요.'};emit();return;}
 current={...DEFAULT,uid:user.id,email:user.email,role:'pending'};emit();
 const client=getClient();
 stopProfile=watchTable(client,'profiles',async()=>checked(await client.from('profiles').select('*').eq('uid',user.id).single()),profile=>{
  if(id!==version)return;current={...profile,email:user.email,canChangePassword:user.identities?.some(p=>p.provider==='email')||false};remember();emit();
 },e=>{if(id===version){current={...current,role:'pending',error:errorText(e)};emit();}},`uid=eq.${user.id}`);
}
async function init(){
 if(!started)started=(async()=>{const client=getClient();const {session}=checked(await client.auth.getSession());await watch(session?.user);client.auth.onAuthStateChange((_event,session)=>{setTimeout(()=>watch(session?.user),0);});return client;})().catch(e=>{started=null;current={...current,error:errorText(e)};emit();throw e;});
 return started;
}
async function client(){const supabase=await init();const {session}=checked(await supabase.auth.getSession());return {supabase,ownerId:session?.user.id,projectId:supabase.supabaseUrl};}
async function requireMember(){const result=await client();if(!member()||result.ownerId!==current.uid)throw new Error('회원 로그인이 필요합니다.');return result.supabase;}
async function token(){const c=await requireMember();return checked(await c.auth.getSession()).session.access_token;}
async function login(email,password,expectedUid){const c=await init();const {user}=checked(await c.auth.signInWithPassword({email:email.trim(),password}));if(expectedUid&&user.id!==expectedUid){await c.auth.signOut();throw new Error('선택한 프로필의 계정으로 로그인해 주세요.');}await watch(user);}
async function signup(nickname,email,password){
 if(!nickname.trim()||nickname.trim().length>20)throw new Error('닉네임은 1~20자로 입력해 주세요.');
 if(!validEmail(email))throw new Error('올바른 이메일을 입력해 주세요.');
 const c=await init(),data=checked(await c.auth.signUp({email:email.trim(),password,options:{data:{nickname:nickname.trim()},emailRedirectTo:location.origin}}));
 if(!data.session)return {confirmationRequired:true};await watch(data.user);return {confirmationRequired:false};
}
async function google(expectedUid){const c=await init();if(expectedUid)sessionStorage.setItem('aura-oauth-expected',expectedUid);else sessionStorage.removeItem('aura-oauth-expected');checked(await c.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin,queryParams:{prompt:'select_account'}}}));}
async function useDefault(){const c=await init();checked(await c.auth.signOut());await watch(null);}
async function directory(callback){const refresh=()=>callback({rows:known()});refresh();window.addEventListener('storage',refresh);return ()=>window.removeEventListener('storage',refresh);}
async function update(changes){
 const c=await requireMember();const allowed=['nickname','photoURL','background','backgroundURL','uiAccent'];
 if(Object.keys(changes).some(k=>!allowed.includes(k)))throw new Error('허용되지 않는 변경입니다.');
 if(changes.nickname!==undefined){changes.nickname=changes.nickname.trim();if(!changes.nickname||changes.nickname.length>20)throw new Error('닉네임은 1~20자로 입력해 주세요.');}
 const profile=checked(await c.from('profiles').update(changes).eq('uid',current.uid).select().single());current={...current,...profile};remember();emit();
}
async function changePassword(oldPassword,password){const c=await requireMember();if(!current.canChangePassword)throw new Error('Google 계정 설정에서 변경해 주세요.');checked(await c.auth.signInWithPassword({email:current.email,password:oldPassword}));checked(await c.auth.updateUser({password}));}
function safeImage(value){try{const url=new URL(value),base=new URL(getClient().supabaseUrl);return url.origin===base.origin&&url.pathname.startsWith('/storage/v1/object/public/profile-images/')?url.href:'';}catch{return '';}}
async function upload(file,kind,progress){
 const c=await requireMember(),uid=current.uid;
 if(!['avatar','background'].includes(kind))throw new Error('잘못된 이미지 종류입니다.');
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024)throw new Error('5MB 이하의 JPG, PNG, WebP 이미지를 선택해 주세요.');
    let bitmap;try{bitmap=await createImageBitmap(file);}catch{throw new Error("이미지를 읽을 수 없습니다. 다른 파일을 선택해 주세요.");}
    if(bitmap.width*bitmap.height>25000000){bitmap.close();throw new Error("이미지 해상도가 너무 큽니다. 2,500만 화소 이하로 줄여 주세요.");}
    const scale=Math.min(1,(kind==="avatar"?768:1920)/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",.88));if(!blob)throw new Error("이미지를 변환하지 못했습니다.");

 const bucket=c.storage.from('profile-images'),path=`${uid}/${kind}/${crypto.randomUUID()}.jpg`;progress?.(0);
 checked(await bucket.upload(path,blob,{contentType:'image/jpeg'}));progress?.(100);
 const url=bucket.getPublicUrl(path).data.publicUrl;
 if(current.uid!==uid||!member()){await bucket.remove([path]);throw new Error('계정이 변경되어 사진을 적용하지 않았습니다.');}
 const key=kind==='avatar'?'photoURL':'backgroundURL',old=safeImage(current[key]);
 await update({[key]:url});
 if(old){const oldPath=decodeURIComponent(new URL(old).pathname.split('/profile-images/')[1]);if(oldPath.startsWith(`${uid}/${kind}/`))await bucket.remove([oldPath]);}return url;
}
async function members(callback){const c=await requireMember();if(!['admin','superadmin'].includes(current.role))throw new Error('관리자만 이용할 수 있습니다.');return watchTable(c,'profiles',()=>readAll(()=>c.from('profiles').select('*').order('uid')),rows=>callback({rows}),e=>callback({error:errorText(e)}));}
async function setRole(uid,role){const c=await requireMember();checked(await c.rpc('set_member_role',{target_uid:uid,new_role:role}));}
Drive.account={init,client,login,signup,google,useDefault,directory,update,changePassword,upload,members,setRole,promote:uid=>setRole(uid,'admin'),token,member,errorText,safeImage,validEmail,checkEmail:async()=>null,get current(){return {...current};},subscribe(fn){listeners.add(fn);fn({...current});return ()=>listeners.delete(fn);}};
