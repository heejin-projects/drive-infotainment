import M from './analytics.js';
export function summarize(allRows,driver,status){
 const rows=driver?allRows.filter(r=>r.user===driver):allRows,times=rows.map(r=>r.timestamp).filter(Number.isFinite);
 const stats=key=>{const s=M.stats(rows,key);return {validSamples:s.count,excludedSamples:s.excluded,average:s.average===null?null:Math.round(s.average*100)/100,maximum:s.max};};
 const levels={},issues={};for(const row of rows){const level=['INFO','WARNING','ERROR','CRITICAL','DEBUG'].includes(row.level)?row.level:'UNKNOWN';levels[level]=(levels[level]||0)+1;for(const issue of row.issues||[]){if(['timestamp','user','level','format','Speed','Accel','Dist','EngTemp','FuelEff','GForce','Location','Brake','Event','Impact'].includes(issue))issues[issue]=(issues[issue]||0)+1;}}
 const accelerations=rows.map(r=>r.metrics?.acceleration).filter(Number.isFinite);
 return {source:'Supabase telematics_logs',status,scope:driver?'선택한 운전자 1명':'저장된 전체 운전자',driverCount:new Set(rows.map(r=>r.user).filter(Boolean)).size,records:rows.length,
  periodKST:times.length?{from:M.day(times.reduce((a,b)=>Math.min(a,b),Infinity)),to:M.day(times.reduce((a,b)=>Math.max(a,b),-Infinity))}:null,
  levels,rowsWithIssues:rows.filter(r=>r.issues?.length).length,missingOrInvalidFields:issues,speedKmh:stats('speed'),accelerationMps2:stats('acceleration'),engineTemperatureC:stats('engineTemperature'),fuelEfficiencyKmPerL:stats('fuelEfficiency'),
  accelerationReference:{thresholdMps2:3,validSamples:accelerations.length,aboveOrEqual3:accelerations.filter(x=>x>=3).length,belowOrEqualMinus3:accelerations.filter(x=>x<=-3).length,meaning:'표본 수이며 독립적인 사건 횟수가 아님. ±3은 앱의 참고 기준.'},
  limitations:['시간 가중 통계가 아닌 유효 표본의 산술평균','원본 내용, 좌표, 인증 ID는 포함하지 않음','누적 주행거리, 정비 이력과 차량 모델은 확인되지 않음']};
}
