import Drive from './registry.js';
import LogParser from '../../shared/log-parser.cjs';
import {checked,readAll,watchTable} from './supabase.js';
async function open(){
 const account=Drive.account.current;
 if(!['user','admin','superadmin'].includes(account.role))throw new Error('회원 로그인이 필요합니다.');
 const {supabase:c,ownerId,projectId}=await Drive.account.client();
 if(ownerId!==account.uid)throw new Error('로그인한 사용자만 조회할 수 있습니다.');
 const admin=['admin','superadmin'].includes(account.role),stops=new Set();
 const cleanQuery=()=>{let q=c.from('telematics_logs').select('*').order('id');return admin?q:q.eq('driver_uid',ownerId);};
 const readClean=async()=>(await readAll(cleanQuery)).map(row=>({...row.data,id:row.id}));
 function observe(table,read,next,fail,filter){const stop=watchTable(c,table,read,next,fail,filter);stops.add(stop);return ()=>{stop();stops.delete(stop);};}
 async function write(items){checked(await c.rpc('save_telematics_logs',{items:items.map(({id,...source})=>({id,source,parsed:LogParser.parse(source.log)}))}));}
 return {projectId,readClean,
  subscribeClean(fn,fail){return observe('telematics_logs',readClean,rows=>fn({rows,cached:false}),fail,admin?undefined:`driver_uid=eq.${ownerId}`);},
  subscribe(fn){let rows=[],rawCount=0,cleanReady=false,rawReady=false;const emit=()=>{if(cleanReady&&rawReady)fn({rows,rawCount});};const fail=error=>fn({error});
   const clean=this.subscribeClean(data=>{rows=data.rows;cleanReady=true;emit();},fail);
   const raw=observe('raw_telematics_logs',async()=>{let q=c.from('raw_telematics_logs').select('id',{count:'exact',head:true});if(!admin)q=q.eq('owner_id',ownerId);const result=await q;checked(result);return result.count;},count=>{rawCount=count;rawReady=true;emit();},fail,admin?undefined:`owner_id=eq.${ownerId}`);
   return ()=>{clean();raw();};
  },write,
  async repair(cursor){let q=c.from('raw_telematics_logs').select('*').eq('owner_id',ownerId).order('id').limit(100);if(cursor)q=q.gt('id',cursor);const rows=checked(await q);if(rows.length)await write(rows.map(row=>({...row.data,id:row.source_id})));return {scanned:rows.length,repaired:rows.length,nextCursor:rows.length===100?rows.at(-1).id:null};},
  close(){stops.forEach(stop=>stop());stops.clear();}
 };
}
Drive.logStore={open};
