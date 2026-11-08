<script setup>
import {computed,reactive,ref,watch} from 'vue';import M from '../models/analytics.js';import MetricChart from '../components/MetricChart.vue';
const props=defineProps({rows:{type:Array,required:true},total:{type:Number,required:true},pending:{type:Boolean,default:false},showUser:{type:Boolean,default:false},userEmails:{type:Object,default:()=>({})}});
const userLabel=uid=>props.userEmails[uid]||uid||'사용자 누락';
const limits=reactive({...M.defaults}),draft=reactive({...M.defaults}),page=ref(0),expanded=ref(null);
const fields=[['speed','속도','km/h','#8bddd0'],['engineTemperature','엔진 온도','°C','#f1c779'],['acceleration','가감속','m/s²','#a6b7ff'],['fuelEfficiency','연비','km/L','#efb4b8']];
const selected=computed(()=>props.rows);
const result=computed(()=>M.analyze(selected.value,limits));const pages=computed(()=>Math.max(1,Math.ceil(selected.value.length/50)));
const visible=computed(()=>selected.value.slice(page.value*50,(page.value+1)*50));
watch(()=>props.rows,()=>{page.value=0;expanded.value=null;});watch(page,()=>expanded.value=null);watch(pages,n=>page.value=Math.min(page.value,n-1));
const format=v=>v===null?'—':v.toLocaleString('ko-KR',{maximumFractionDigits:2});
const time=ms=>Number.isFinite(ms)?new Date(ms).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}):'시간 누락';
const eventNames={AirbagDeployed:'에어백 작동',Collision:'충돌'};
const eventLabel=event=>eventNames[event]||event||'—';
const names=Object.fromEntries(fields.map(([key,label])=>[key,label]));
const detailLabels={...names,distance:'주행 거리',brake:'브레이크',event:'이벤트',impact:'충격 정도',gForce:'충격 가속도',location:'위치'};
const detailUnits={speed:'km/h',acceleration:'m/s²',distance:'km',engineTemperature:'°C',fuelEfficiency:'km/L',gForce:'G'};
function detailValue(key,value){
 if(value===null||value===undefined||value==='')return '값 없음';
 if(key==='event')return eventLabel(value);
 if(key==='brake')return {ON:'작동',OFF:'미작동'}[value]||value;
 if(key==='impact')return {Low:'낮음',Medium:'중간',High:'높음'}[value]||value;
 if(key==='location'&&typeof value==='object')return value.lat+', '+value.lng;
 return typeof value==='object'?JSON.stringify(value):String(value);
}
const issueLabels={Speed:'속도',Accel:'가감속',Dist:'주행 거리',EngTemp:'엔진 온도',FuelEff:'연비',GForce:'충격 가속도',Brake:'브레이크',Event:'이벤트',Impact:'충격 정도',Location:'위치',timestamp:'시간',user:'사용자',level:'등급',format:'로그 형식'};
const alerts=computed(()=>Object.keys(limits).map(key=>({key,label:names[key],count:selected.value.filter(row=>M.anomalies(row,limits).includes(key)).length})));
</script>
<template><section class="analytics-page" aria-label="주행 분석">
<div class="log-section-heading analysis-heading"><div><span class="section-index">02</span><h2>주행 요약</h2></div></div><div class="analytics-summary"><div v-for="[key,label,unit,color] in fields" :key="key" :style="{'--metric-color':color}"><span>{{key==='speed'?'최고':'평균'}} {{label}}</span><strong>{{format(key==='speed'?result.summary[key].max:result.summary[key].average)}} <em>{{unit}}</em></strong><small>유효 {{result.summary[key].count.toLocaleString()}} · 제외 {{result.summary[key].excluded.toLocaleString()}} 표본</small></div></div>
<section class="anomaly-card" aria-label="이상치 감지" :class="{warning:result.alerts.length}">
<div class="analytics-alert" :class="{warning:result.alerts.length}" role="status"><template v-if="selected.length"><div class="alert-total"><span>기준 초과 기록</span> <strong>{{result.alerts.length.toLocaleString()}}건</strong></div><div class="alert-breakdown"><span v-for="item in alerts" :key="item.key" class="alert-chip" :class="{active:item.count}">{{item.label}} <b>{{item.count.toLocaleString()}}건</b></span></div></template><span v-else>분석할 기록이 없습니다.</span></div>
<details class="analytics-thresholds"><summary><span>이상치 감지 기준 설정</span><span class="threshold-chevron" aria-hidden="true"></span></summary><form @submit.prevent="Object.assign(limits,draft)"><label><span>속도 <small>초과</small></span><span class="threshold-input"><input v-model.number="draft.speed" name="speed" type="number" min="1" max="500" required><span>km/h</span></span></label><label><span>엔진 온도 <small>초과</small></span><span class="threshold-input"><input v-model.number="draft.engineTemperature" name="engineTemperature" type="number" min="1" max="300" required><span>°C</span></span></label><label><span>가감속 <small>절댓값 초과</small></span><span class="threshold-input"><input v-model.number="draft.acceleration" name="acceleration" type="number" min="0.1" max="100" step="0.1" required><span>m/s²</span></span></label><button type="submit">기준 적용</button></form></details>
</section>
<div class="log-section-heading chart-heading"><div><span class="section-index">03</span><h2>주행 흐름</h2></div></div><div class="analytics-charts"><MetricChart v-for="[key,label,unit,color] in fields" :key="key" :metric="key" :title="(key==='speed'?'최고 ':key==='engineTemperature'?'':'평균 ')+label" :unit="unit" :color="color" :series="result.series" :type="key==='acceleration'?'bar':'line'"/></div>
<div class="log-section-heading records-heading"><div><span class="section-index">04</span><h2>주행 기록</h2></div><span class="records-meta">조회 {{selected.length.toLocaleString()}}건 / 전체 {{total.toLocaleString()}}건</span></div>

<div class="analytics-table-wrap" tabindex="0" role="region" aria-label="주행 기록 및 원본 로그"><table class="analytics-table" aria-label="필터에 해당하는 주행 기록 및 원본 로그"><thead><tr><th scope="col">시간</th><th v-if="showUser" scope="col">사용자 이메일</th><th scope="col">등급</th><th scope="col">이벤트</th><th v-for="[key,label,unit] in fields" :key="key" scope="col">{{label}}<br>{{unit}}</th><th scope="col">확인 사항</th><th scope="col">원본 로그</th></tr></thead><tbody>
<template v-for="row in visible" :key="row.id">
<tr class="driving-record" :class="{'has-anomaly':M.anomalies(row,limits).length,'is-expanded':expanded===row.id}"><td>{{time(row.timestamp)}}</td><td v-if="showUser">{{userLabel(row.user)}}</td><td><span class="record-level" :class="row.level?.toLowerCase()">{{row.level}}</span></td><td><span class="record-event" :title="row.metrics?.event">{{eventLabel(row.metrics?.event)}}</span></td><td v-for="[key] in fields" :key="key">{{format(M.value(row,key))}}</td><td><span class="record-check">{{M.anomalies(row,limits).map(k=>names[k]+' 초과').join(' · ')||'—'}}</span><small v-if="row.issues?.length" class="record-missing">누락·오류 {{row.issues.length}}개</small></td><td><button class="record-toggle" :aria-expanded="expanded===row.id" :aria-controls="'record-'+row.id" :aria-label="time(row.timestamp)+(showUser?' '+userLabel(row.user):'')+' 원본 '+(expanded===row.id?'닫기':'보기')" @click="expanded=expanded===row.id?null:row.id">{{expanded===row.id?'닫기 −':'원본 보기 ＋'}}</button></td></tr>
<tr v-if="expanded===row.id" class="record-expanded"><td :colspan="showUser?10:9"><div :id="'record-'+row.id" class="record-source"><div class="record-source-heading"><span class="record-file">{{row.filename||'파일 정보 없음'}}</span><span class="record-line">{{row.lineNumber||'—'}}행</span></div><dl class="record-metrics"><div v-for="(value,key) in row.metrics" :key="key" :class="{'is-missing':value===null,'is-location':key==='location'}"><dt>{{detailLabels[key]||key}}</dt><dd>{{detailValue(key,value)}} <small v-if="value!==null&&value!==undefined&&detailUnits[key]">{{detailUnits[key]}}</small></dd></div></dl><p v-if="row.issues?.length" class="record-issues"><span>누락·오류</span> {{row.issues.map(key=>issueLabels[key]||key).join(' · ')}}</p><div class="record-raw-label">원본 로그</div><pre>{{row.raw||'원본 로그가 없습니다.'}}</pre></div></td></tr>
</template><tr v-if="!selected.length"><td :colspan="showUser?10:9" class="records-empty"><strong>{{pending?'원본 저장 완료 · 정제를 기다리고 있습니다':'조건에 맞는 기록이 없습니다'}}</strong><p>필터를 조정하거나 파일·1,000행 예제를 업로드하세요.</p></td></tr></tbody></table></div><div class="analytics-pagination"><button class="analytics-prev" :disabled="page===0" @click="page--">이전</button><span>{{page+1}} / {{pages}}</span><button class="analytics-next" :disabled="page+1>=pages" @click="page++">다음</button></div></section></template>
