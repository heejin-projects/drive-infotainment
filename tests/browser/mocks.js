export async function mockServices(page){
 await page.route('https://**/*',route=>route.abort());
 await page.route('**/api/config',route=>route.fulfill({json:{mapsKey:'',routes:false,weather:false}}));
 await page.route('**/src/services/index.js',route=>route.fulfill({contentType:'text/javascript',body:`
 import D from '/src/services/index.js?qa=original';
 import Parser from '/shared/log-parser.cjs';
 const initial={uid:'default',nickname:'SSAFY',role:'default',photoURL:'',background:'night',email:'',canChangePassword:false};
 const qa=window.__qa={account:initial,rows:[],raw:[],turns:[],logListeners:new Set(),accountListeners:new Set(),historyListeners:new Set(),closed:0,settings:[],roles:[],logError:null};
 qa.emitLogs=()=>qa.logListeners.forEach(f=>f({rows:qa.rows,rawCount:qa.raw.length,cached:false}));
 qa.emitAccount=user=>{qa.account={...initial,...user};qa.accountListeners.forEach(f=>f(qa.account));};
 qa.emitTurns=()=>qa.historyListeners.forEach(f=>f([...qa.turns]));
 Object.defineProperty(D.account,'current',{configurable:true,get:()=>qa.account});
 Object.assign(D.account,{init:async()=>{},member:()=>['user','admin','superadmin'].includes(qa.account.role),subscribe(fn){qa.accountListeners.add(fn);fn(qa.account);return ()=>qa.accountListeners.delete(fn);},
  directory:async fn=>{fn({rows:[{uid:'alice',nickname:'Alice',photoURL:''}]});return ()=>{};},
  login:async(email,password,uid)=>{if(password==='wrongpw')throw new Error('로그인 실패');qa.emitAccount({uid:uid||'alice',nickname:'Alice',email,role:'user',canChangePassword:true});},
  signup:async(nickname,email)=>qa.emitAccount({uid:'new',nickname,email,role:'user',canChangePassword:true}),
  google:async()=>qa.emitAccount({uid:'google',nickname:'Google',role:'user'}),
  useDefault:async()=>qa.emitAccount(initial),checkEmail:async email=>email==='duplicate@example.com',
  update:async changes=>{qa.settings.push(changes);qa.emitAccount({...qa.account,...changes});},changePassword:async()=>{},
  members:async fn=>{fn({rows:qa.memberRows||[{uid:'other',nickname:'Other',email:'other@example.com',role:'user'}]});return ()=>{};},
  setRole:async(uid,role)=>qa.roles.push({uid,role}),token:async()=>'mock-token'
 });
 D.logStore.open=async()=>({close(){},readClean:async()=>qa.rows,
  subscribe(fn){qa.logError=error=>fn({error});qa.logListeners.add(fn);fn({rows:qa.rows,rawCount:qa.raw.length});return ()=>{qa.logListeners.delete(fn);qa.closed++;};},
  subscribeClean(fn,fail){qa.logListeners.add(fn);qa.logError=fail;fn({rows:qa.rows,cached:false});return ()=>{qa.logListeners.delete(fn);qa.closed++;};},
  write:async items=>qa.raw.push(...items),repair:async()=>{qa.rows=qa.raw.map(x=>({...Parser.parse(x.log),id:x.id,filename:x.filename,lineNumber:x.lineNumber}));qa.emitLogs();return {scanned:qa.raw.length,nextCursor:null};}
 });
 D.chatStore.open=async()=>({subscribe(fn){qa.historyListeners.add(fn);fn([...qa.turns]);return ()=>qa.historyListeners.delete(fn);},begin:async m=>{if(!qa.turns.some(t=>t.id===m.turnId))qa.turns.push({id:m.turnId,question:m.content,driver:m.driver,answer:'',status:'queued',createdAt:new Date(m.time).toISOString(),updatedAt:new Date(m.time).toISOString()});qa.emitTurns();}});
 export default D;
 `}));
}
