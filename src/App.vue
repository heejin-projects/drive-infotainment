<script setup>
import {computed,onMounted,onUnmounted,ref} from 'vue';
import {state,go,initialize,weather,weatherIcon} from './stores/drive.js';
import D from './services/index.js';
import ModalDialog from './components/ModalDialog.vue';
import Icon from './components/Icon.vue';import Avatar from './components/Avatar.vue';
import HomeView from './views/HomeView.vue';import NavigationView from './views/NavigationView.vue';import WeatherView from './views/WeatherView.vue';
import LogsView from './views/LogsView.vue';import ChatView from './views/ChatView.vue';
import ProfilesView from './views/ProfilesView.vue';import AuthView from './views/AuthView.vue';import SettingsView from './views/SettingsView.vue';
const views={home:HomeView,navigation:NavigationView,weather:WeatherView,logs:LogsView,chat:ChatView,users:ProfilesView,login:AuthView,signup:AuthView,'account-settings':SettingsView};
const tabs=[['home','홈','house'],['navigation','내비게이션','navigation'],['weather','날씨','sun'],['logs','로그','chart-no-axes-combined'],['chat','AI 챗봇','message-circle']];
const clock=computed(()=>new Date(state.clock).toLocaleTimeString('ko-KR',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit',hour12:false}));
const date=computed(()=>new Date(state.clock).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric',weekday:'long'}));
const accent=computed(()=>['#8bddd0','#a6b7ff','#f1c779','#a9c6a0','#efb4b8','#a6c9ef'].includes(state.account.uiAccent)?state.account.uiAccent:null);
const theme=computed(()=>({'--profile-background':D.account.safeImage(state.account.backgroundURL)?`url(${JSON.stringify(D.account.safeImage(state.account.backgroundURL))})`:'none',...(accent.value?{'--theme-accent':accent.value,'--accent':accent.value,'--theme-on-accent':'#17282b'}:{})}));
let stop;onMounted(()=>stop=initialize());onUnmounted(()=>stop?.());
</script>
<template>
<main class="cockpit"><div class="outer-brand"><span class="brand-mark">A</span><span>AURA <b>DRIVE</b></span><small>YOUR SPACE. YOUR JOURNEY.</small></div><div class="dashboard-texture" aria-hidden="true"></div>
<section class="tablet" aria-label="차량용 인포테인먼트" :data-background="state.account.background||'night'" :data-ui-accent="accent" :style="theme">
 <header class="statusbar"><div class="status-left"><span class="brand-mark mini">A</span><span class="clock">{{clock}}</span><span class="header-welcome">안녕하세요! {{state.account.nickname}}님</span><span class="header-date">{{date}}</span></div><div class="status-right"><span class="header-weather"><Icon :name="weatherIcon(weather.kind)" :size="18"/>{{weather.temp}}° <small>{{state.weatherLive?'예보':'예시'}}</small></span><span class="divider"></span><span class="status-signal"><Icon name="signal" :size="17"/>{{state.mapLive?'LIVE':'DEMO'}}</span><button class="icon-button" aria-label="설정" @click="go('account-settings')"><Icon name="settings-2"/></button><button class="avatar-small" aria-label="사용자 전환" @click="go('users')"><Avatar :user="state.account"/></button></div></header>
 <div class="workspace" :class="state.screen"><component :is="views[state.screen]" :key="state.screen+(['account-settings','chat'].includes(state.screen)?state.account.uid:'')"/></div>
 <footer class="bottom-bar"><div class="footer-brand">AURA<span> OS 2.0</span></div><nav aria-label="주 메뉴"><button v-for="[id,label,icon] in tabs" :key="id" :data-screen="id" :class="{active:state.screen===id}" :aria-current="state.screen===id?'page':undefined" @click="go(id)"><Icon :name="icon" :size="21"/><span>{{label}}</span></button></nav><div class="footer-right" aria-hidden="true"></div></footer>
 <ModalDialog v-if="state.restricted" labelledby="restricted-title" @close="state.restricted=false"><h2 id="restricted-title">회원 로그인이 필요해요</h2><p>기본 계정으로는 챗봇을 이용할 수 없습니다. 회원으로 로그인해 주세요.</p><div class="account-actions"><button class="account-button" autofocus @click="state.restricted=false">닫기</button><button class="account-button primary" @click="state.restricted=false;go('users')">사용자 전환</button></div></ModalDialog>
</section><div class="under-tablet"><span>DESIGNED AROUND YOU.</span><span>AURA DRIVE <i></i> INFOTAINMENT CONCEPT</span></div>
<div v-if="state.notice" class="toast" role="status"><span>{{state.notice}}</span><button aria-label="알림 닫기" @click="state.notice=''"><Icon name="x" :size="16"/></button></div>
</main>
</template>
