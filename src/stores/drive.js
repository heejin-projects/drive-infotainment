import {reactive, computed} from 'vue';
import axios from 'axios';
import D from '../services/index.js';
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
const raw=(key,fallback)=>{try{return localStorage.getItem(key)||fallback;}catch{return fallback;}};
const history=read('aura-history',[]),routeColor=raw('aura-route-color','#8bddd0');
export const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
const position=read('aura-position',null);
const located=position&&Number.isFinite(position.lat)&&Number.isFinite(position.lng)&&Math.abs(position.lat)<=90&&Math.abs(position.lng)<=180;
export const state=reactive({screen:'home',selection:null,account:D.account.current,notice:'',restricted:false,clock:Date.now(),
  position:located?position:{lat:37.5219,lng:127.0399},located:!!located,locationBusy:false,
  config:{mapsKey:'',routes:false,weather:false},mapLive:false,weatherLive:false,forecasts:D.forecastDemo(),
  query:'',history:Array.isArray(history)?history.filter(v=>typeof v==='string').slice(0,8):[],results:D.places.slice(0,3),searched:false,searching:false,selected:null,route:null,routing:false,zoom:1,
  routeColor:['#8bddd0','#a6b7ff','#f1c779'].includes(routeColor)?routeColor:'#8bddd0',thick:raw('aura-route-thick','false')==='true'});
export const member=computed(()=>['user','admin','superadmin'].includes(state.account.role));
export const weather=computed(()=>state.forecasts[0]);
export const weatherIcon=kind=>kind==='rain'?'cloud-rain':kind==='cloud'?'cloud':'sun';
export const locationLabel=computed(()=>state.locationBusy?'현재 위치 확인 중…':state.located?'현재 위치':'기본 위치 · 서울, 강남구');
let noticeTimer,weatherVersion=0,searchVersion=0,routeVersion=0;
export function notify(text){state.notice=text;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>state.notice='',5000);}
export function go(screen,options={}){
  if(screen==='analytics')screen='logs';
  if(!['home','navigation','weather','logs','analytics','chat','users','login','signup','account-settings'].includes(screen))return;
  if(screen==='chat'&&!member.value){state.restricted=true;return;}
  state.selection=options.selection||null;state.screen=screen;
}
export async function loadWeather(){
  if(!state.config.weather||state.locationBusy)return;
  const id=++weatherVersion;state.weatherLive=false;
  try{const {data}=await axios.get('/api/weather',{params:state.position,timeout:15000});if(id===weatherVersion){state.forecasts=data.list;state.weatherLive=true;}}
  catch{if(id===weatherVersion){state.forecasts=D.forecastDemo();notify('날씨 연결에 실패했습니다. 예시 예보를 표시합니다.');}}
}
export function locate(){
  if(state.locationBusy)return;
  if(!navigator.geolocation){notify('위치 정보를 지원하지 않는 브라우저입니다.');return;}
  state.locationBusy=true;
  navigator.geolocation.getCurrentPosition(p=>{
    routeVersion++;state.route=null;state.routing=false;state.position={lat:p.coords.latitude,lng:p.coords.longitude};state.located=true;save('aura-position',state.position);
    state.locationBusy=false;D.maps.update(state);D.maps.center(state.position);loadWeather();
  },e=>{state.locationBusy=false;notify(e.code===1?'사이트 설정에서 위치 권한을 허용해 주세요.':'현재 위치를 가져오지 못했습니다. 다시 시도해 주세요.');loadWeather();},{enableHighAccuracy:true,timeout:15000,maximumAge:0});
}
export async function search(query){
  query=query.trim();if(!query)return;
  state.query=query;state.searched=true;state.searching=true;
  state.history=[query,...state.history.filter(x=>x!==query)].slice(0,8);save('aura-history',state.history);
  const id=++searchVersion;
  try{const rows=state.mapLive?await D.maps.search(query,state.position):D.places.filter(p=>[p.name,p.address,p.category].some(v=>v.includes(query)));if(id===searchVersion)state.results=rows;}
  catch{if(id===searchVersion){state.results=[];notify('검색에 실패했습니다. 다시 시도해 주세요.');}}
  finally{if(id===searchVersion)state.searching=false;}
}
export async function choose(place){
  const id=++routeVersion;state.selected=place;state.route=null;state.routing=true;
  try{
    let route;
    if(state.mapLive){if(!state.config.routes)throw new Error('경로 API 키가 필요합니다. 목적지 위치만 표시합니다.');route=(await axios.get('/api/directions',{params:{origin:state.position.lng+','+state.position.lat,destination:place.lng+','+place.lat},timeout:15000})).data;}
    else route={points:[[state.position.lat,state.position.lng],[place.lat,place.lng]],minutes:place.minutes||18,km:place.km||'5.2',demo:true};
    if(id===routeVersion)state.route=route;
  }catch(e){if(id===routeVersion)notify(e.message.startsWith('경로')?e.message:'경로를 불러오지 못했습니다.');}
  finally{if(id===routeVersion)state.routing=false;}
}
export function closeRoute(){routeVersion++;state.selected=null;state.route=null;state.routing=false;}
export function initialize(){
  const clock=setInterval(()=>state.clock=Date.now(),1000);
  let key=state.account.uid+':'+state.account.role;
  const stop=D.account.subscribe(account=>{
    const next=account.uid+':'+account.role;state.account=account;
    if(next!==key){key=next;if(['logs','analytics','chat'].includes(state.screen))go('home');}
  });
  D.account.init().catch(()=>{});
  axios.get('/api/config',{timeout:10000}).then(({data})=>{state.config={mapsKey:typeof data.mapsKey==='string'?data.mapsKey:'',routes:!!data.routes,weather:!!data.weather};loadWeather();}).catch(()=>notify('API 서버에 연결하지 못했습니다.'));
  if(!state.located)locate();
  return ()=>{stop();clearInterval(clock);clearTimeout(noticeTimer);};
}
