/* Pure analytics: KST dates, finite samples and bounded time buckets. */
import LogParser from '../../shared/log-parser.cjs';

  const fields=["speed","engineTemperature","acceleration","fuelEfficiency"];
  const defaults={speed:120,engineTemperature:110,acceleration:3};
  const finite=value=>typeof value==="number"&&Number.isFinite(value);
  function value(row,key){const v=row.metrics?.[key];return finite(v)&&(!["speed","fuelEfficiency"].includes(key)||v>=0)?v:null;}
  function day(timestamp){return finite(timestamp)?new Date(timestamp+32400000).toISOString().slice(0,10):"";}
  function normalize(row){
    const parsed=LogParser.parse(row.raw??row.log??"")||{};
    const timestamp=finite(row.timestamp)?row.timestamp:row.timestamp?.toMillis?.()??parsed.timestamp??null;
    return {...parsed,...row,timestamp,level:(row.level||parsed.level)==="WARN"?"WARNING":row.level||parsed.level,
      metrics:row.raw||row.log?{...row.metrics,...parsed.metrics}:{...parsed.metrics,...row.metrics},
      issues:row.raw||row.log?parsed.issues:row.issues??parsed.issues};
  }
  function filter(rows,{start="",end="",level="",user=""}={}){
    if(start&&end&&start>end)return [];
    return rows.filter(r=>(!user||r.user===user)&&(!level||r.level===(level==="WARN"?"WARNING":level))&&
      (!start||day(r.timestamp)&&day(r.timestamp)>=start)&&(!end||day(r.timestamp)&&day(r.timestamp)<=end));
  }
  function stats(rows,key){
    let count=0,sum=0,max=-Infinity;
    for(const row of rows){const v=value(row,key);if(v===null)continue;count++;sum+=v;max=Math.max(max,v);}
    return {count,excluded:rows.length-count,average:count?sum/count:null,max:count?max:null};
  }
  function anomalies(row,limits=defaults){
    return Object.keys(defaults).filter(key=>{const v=value(row,key);return v!==null&&(key==="acceleration"?Math.abs(v):v)>limits[key];});
  }
  function analyze(rows,limits=defaults){
    const summary=Object.fromEntries(fields.map(key=>[key,stats(rows,key)]));
    const alerts=rows.filter(r=>anomalies(r,limits).length);
    const timed=rows.filter(r=>finite(r.timestamp)).sort((a,b)=>a.timestamp-b.timestamp);
    const first=timed[0]?.timestamp??0,last=timed.at(-1)?.timestamp??first;
    const width=Math.max(1000,Math.ceil((last-first+1)/120));
    const buckets=new Map();
    for(const row of timed){const index=Math.floor((row.timestamp-first)/width);if(!buckets.has(index))buckets.set(index,[]);buckets.get(index).push(row);}
    const series=[...buckets].map(([index,items])=>({timestamp:first+index*width,end:Math.min(last,first+(index+1)*width-1),
      ...Object.fromEntries(fields.map(key=>{const s=stats(items,key);return [key,["speed","engineTemperature"].includes(key)?s.max:s.average];}))}));
    return {summary,alerts,series,untimed:rows.length-timed.length};
  }
  export default {fields,defaults,value,day,normalize,filter,stats,anomalies,analyze};
