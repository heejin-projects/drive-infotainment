<script setup>
import {onMounted,onBeforeUnmount,ref,watch} from 'vue';import Chart from 'chart.js/auto';
const props=defineProps({metric:String,title:String,unit:String,color:String,series:Array,type:{type:String,default:'line'}});
const canvas=ref(null);let chart;
const time=ms=>new Date(ms).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
function update(){if(!chart)return;chart.data.labels=props.series.map(b=>time(b.timestamp)+' ~ '+time(b.end));chart.data.datasets[0].data=props.series.map(b=>b[props.metric]);chart.update('none');}
onMounted(()=>{chart=new Chart(canvas.value,{type:props.type,data:{labels:[],datasets:[{label:props.title+' ('+props.unit+')',data:[],borderColor:props.color,backgroundColor:props.color+'55',borderWidth:2,pointRadius:2,spanGaps:false}]},options:{responsive:true,maintainAspectRatio:false,animation:false,plugins:{legend:{display:false}},scales:{x:{ticks:{color:'#a9b5bc',maxTicksLimit:4,maxRotation:0,callback:function(v){return this.getLabelForValue(v).split(' ~ ')[0];}},grid:{display:false}},y:{ticks:{color:'#a9b5bc'},grid:{color:'#ffffff12'}}}}});update();});
watch(()=>props.series,update);onBeforeUnmount(()=>chart?.destroy());
</script>
<template><article><h2>{{title}} <small>{{unit}} · {{['speed','engineTemperature'].includes(metric)?'구간 최댓값':'구간 표본 평균'}}</small></h2><div><canvas ref="canvas" :data-metric="metric" role="img" :aria-label="title+' 차트'">아래 상세 데이터 표에서 값을 확인할 수 있습니다.</canvas></div></article></template>
