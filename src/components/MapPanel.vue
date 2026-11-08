<script setup>
import {onMounted,onBeforeUnmount,watch,ref} from 'vue';
import D from '../services/index.js';import {state,go,locate,closeRoute,notify} from '../stores/drive.js';
import Icon from './Icon.vue';import DemoMap from './DemoMap.vue';
const props=defineProps({home:Boolean});
let alive=true;
function mount(){D.maps.mount(state,()=>{if(alive)state.mapLive=true;},()=>{if(alive){state.mapLive=false;notify('지도 연결에 실패했습니다. 데모 지도를 표시합니다.');}});}
onMounted(mount);watch(()=>state.config.mapsKey,mount);
watch(()=>[state.selected,state.route,state.routeColor,state.thick],()=>D.maps.update(state),{deep:true,flush:'post'});
function zoom(amount){state.zoom=Math.max(.8,Math.min(1.8,Math.round((state.zoom+amount)*10)/10));D.maps.zoom(state);}
onBeforeUnmount(()=>{alive=false;D.maps.cleanup();state.mapLive=false;});
</script>
<template><div class="map-shell" :class="{'route-visible':!home&&state.selected}"><div class="map-surface"><DemoMap/></div>
<button v-if="home" class="map-search" @click="go('navigation')"><Icon name="search"/><span>목적지를 검색해 보세요</span><span class="search-key"><Icon name="arrow-up-right"/></span></button>
<div class="map-badge"><i></i>{{state.mapLive?'Kakao Maps':'서울 · 데모 지도'}}</div>
<div class="map-controls"><span class="compass"><b>N</b><Icon name="navigation" :size="17"/></span><button aria-label="지도 확대" :disabled="state.zoom>=1.8" @click="zoom(.2)"><Icon name="plus"/></button><button aria-label="지도 축소" :disabled="state.zoom<=.8" @click="zoom(-.2)"><Icon name="minus"/></button><button aria-label="현재 위치로 이동" :disabled="state.locationBusy" @click="locate"><Icon name="crosshair"/></button></div>
<div v-if="home||!state.selected" class="map-location"><span class="map-scale">{{Math.round(500/state.zoom)}} m<i></i></span></div>
<div v-else class="route-card"><div class="route-top"><span class="route-icon"><Icon name="navigation"/></span><div><small>{{state.routing?'경로 탐색 중':state.route?.demo?'데모 경로 미리보기':'목적지'}}</small><strong>{{state.selected.name}}</strong></div><button class="icon-button" aria-label="경로 닫기" @click="closeRoute"><Icon name="x"/></button></div><div v-if="state.route" class="route-details"><strong>{{state.route.minutes}}<small>분</small></strong><span>{{state.route.km}} km</span><span>{{state.route.demo?'예시 경로 · 실제 주행용 아님':'예상 소요 시간'}}</span></div></div>
</div></template>
