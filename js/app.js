/* 화면 전환과 UI 동작: 표준 DOM API + 이벤트 리스너 */
(() => {
  "use strict";
  const D=window.Drive, $=(selector,root=document)=>root.querySelector(selector);
  const $$=(selector,root=document)=>Array.from(root.querySelectorAll(selector));
  const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function icon(name,size=20) {
    return (D.icons[name]||D.icons.sun||"").replace(/width="[^"]*"/,'width="'+size+'"').replace(/height="[^"]*"/,'height="'+size+'"');
  }
  function weatherIcon(kind,size=24) {return icon(kind==="rain"?"cloud-rain":kind==="cloud"?"cloud":"sun",size);}
  const state={
    screen:"home",profile:"드라이버",history:[],query:"",results:D.places.slice(0,3),
    searched:false,searching:false,selected:null,route:null,routing:false,
    position:{lat:37.5219,lng:127.0399},located:false,locationBusy:false,
    forecasts:D.forecastDemo(),weatherLive:false,config:{mapsKey:"",routes:false,weather:false},
    mapLive:false,vertical:false,compact:false,day:0,zoom:1,accent:"#8bddd0",thick:false
  };
  let searchId=0,routeId=0,weatherId=0,noticeTimer,settingsReturn;
  try {
    const saved=JSON.parse(localStorage.getItem("aura-history")||"[]");
    if(Array.isArray(saved))state.history=saved.filter(x=>typeof x==="string").slice(0,8);
    state.profile=(localStorage.getItem("aura-profile")||"드라이버").slice(0,12);
  } catch {}
  function save(key,value){try{localStorage.setItem(key,value);}catch{}}
  function clone(name){return document.getElementById(name+"-template").content.cloneNode(true);}
  function notify(message) {
    $(".toast")?.remove();clearTimeout(noticeTimer);
    const toast=document.createElement("div");toast.className="toast";toast.setAttribute("role","status");
    const label=document.createElement("span");label.textContent=message;
    const close=document.createElement("button");close.setAttribute("aria-label","알림 닫기");close.innerHTML=icon("x",16);close.onclick=()=>toast.remove();
    toast.append(label,close);document.body.append(toast);noticeTimer=setTimeout(()=>toast.remove(),5000);
  }
  function updateClock() {
    const date=new Date();
    $(".clock").textContent=date.toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit",hour12:false,timeZone:"Asia/Seoul"});
    $(".header-date").textContent=date.toLocaleDateString("ko-KR",{month:"long",day:"numeric",weekday:"long",timeZone:"Asia/Seoul"});
  }
  function updateHeader() {
    const f=state.forecasts[0];
    $(".header-weather").innerHTML=weatherIcon(f.kind,18)+esc(f.temp)+'° <small>'+(state.weatherLive?"예보":"예시")+"</small>";
    $(".status-signal").innerHTML=icon("signal",17)+(state.mapLive?"LIVE":"DEMO");
    $(".avatar-small").textContent=state.profile.slice(0,1);
    $(".footer-right").innerHTML='<span class="pulse-dot"></span>'+(state.mapLive&&state.weatherLive?"온라인":"데모 모드");
    if($(".profile-heading h1 span"))$(".profile-heading h1 span").textContent=state.profile+"님.";
    if($(".weather-tile")){
      $(".weather-art").innerHTML=weatherIcon(f.kind,42);
      $(".weather-tile h3").innerHTML=esc(f.temp)+'° <small>'+esc(f.description)+"</small>";
      $(".weather-tile p").textContent=state.weatherLive?"시간대별 예보":"서울 · 예시 날씨";
    }
    $$(".location-label").forEach(el=>{el.innerHTML=icon("map-pin",14)+(state.located?"현재 위치":"서울, 강남구")+(state.screen==="weather"?'<span class="sample-tag">'+(state.weatherLive?"실시간 예보":"예시 데이터")+"</span>":"");});
  }
  function updateMapStatus(){
    if($(".map-badge"))$(".map-badge").innerHTML="<i></i>"+(state.mapLive?"Kakao Maps":"서울 · 데모 지도");
    if($(".data-note"))$(".data-note").textContent=state.mapLive?"Kakao Maps 장소 검색":"데모 검색 · 서울 주요 장소 7곳";
    if($(".map-location small"))$(".map-location small").textContent=state.mapLive&&state.located?"현재 위치":"지도 중심";
    if($(".map-location strong"))$(".map-location strong").textContent=state.mapLive&&state.located?"내 위치":"서울특별시 강남구";
    updateHeader();
  }
  function go(screen) {
    if(!["home","navigation","weather"].includes(screen))return;
    state.screen=screen;D.maps.cleanup();
    const workspace=$(".workspace");workspace.className="workspace "+screen;workspace.replaceChildren(clone(screen));
    $$(".bottom-bar nav button").forEach((button,i)=>{
      const active=["home","navigation","weather"][i]===screen;
      button.classList.toggle("active",active);if(active)button.setAttribute("aria-current","page");else button.removeAttribute("aria-current");
    });
    if(screen==="home"){
      $(".navigation-tile").onclick=()=>go("navigation");$(".weather-tile").onclick=()=>go("weather");
      $$(".profile-shortcuts button").forEach((button,i)=>button.onclick=()=>go(i===0?"navigation":"weather"));
      $(".map-search").onclick=()=>{go("navigation");$(".search-form input").focus();};
    }
    if(screen!=="weather"){
      $("[aria-label='지도 확대']").onclick=()=>changeZoom(.2);
      $("[aria-label='지도 축소']").onclick=()=>changeZoom(-.2);
      $("[aria-label='현재 위치로 이동']").onclick=locate;
      renderRoute();changeZoom(0);
      D.maps.mount(state,()=>{state.mapLive=true;updateMapStatus();},()=>{state.mapLive=false;updateMapStatus();notify("지도 연결에 실패했습니다. 데모 지도를 표시합니다.");});
    }
    if(screen==="navigation")bindSearch();
    if(screen==="weather")bindWeather();
    updateHeader();updateMapStatus();
  }

  function bindSearch(){
    const input=$(".search-form input");input.value=state.query;
    input.oninput=()=>{state.query=input.value;renderSuggestions();};
    input.onfocus=renderSuggestions;
    input.onblur=()=>setTimeout(()=>{if(!document.activeElement?.closest(".suggestions"))$(".suggestions")?.remove();},150);
    input.onkeydown=e=>{
      if(e.key==="ArrowDown"&&$(".suggestions button")){e.preventDefault();$(".suggestions button").focus();}
      if(e.key==="Escape")$(".suggestions")?.remove();
    };
    $(".search-form").onsubmit=e=>{e.preventDefault();search(input.value);};
    $$(".search-categories button").forEach(button=>button.onclick=()=>search(button.textContent));
    renderResults();renderRecent();
  }
  function renderSuggestions(){
    $(".suggestions")?.remove();
    const matches=state.history.filter(x=>x.includes(state.query)&&x!==state.query).slice(0,4);
    if(!matches.length)return;
    const box=document.createElement("div");box.className="suggestions";box.setAttribute("aria-label","검색 기록 자동완성");
    matches.forEach((value,i)=>{
      const button=document.createElement("button");button.type="button";button.innerHTML=icon("search",14)+esc(value)+icon("arrow-up-right",14);
      button.onmousedown=e=>e.preventDefault();button.onclick=()=>search(value);
      button.onkeydown=e=>{
        if(e.key==="Escape"){box.remove();$(".search-form input").focus();}
        if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();const buttons=$$("button",box);buttons[(i+(e.key==="ArrowDown"?1:buttons.length-1))%buttons.length].focus();}
      };
      box.append(button);
    });
    $(".search-panel").insertBefore(box,$(".search-categories"));
  }
  function remember(query){state.history=[query,...state.history.filter(x=>x!==query)].slice(0,8);save("aura-history",JSON.stringify(state.history));renderRecent();}
  function renderRecent(){
    if(state.screen!=="navigation")return;$(".recent")?.remove();if(!state.history.length)return;
    const section=document.createElement("div");section.className="recent";section.innerHTML='<span class="eyebrow">최근 검색</span><div></div>';
    state.history.slice(0,3).forEach(value=>{const b=document.createElement("button");b.innerHTML=esc(value)+icon("arrow-up-right",12);b.onclick=()=>search(value);$("div",section).append(b);});
    $(".search-panel").insertBefore(section,$(".data-note"));
  }
  function renderResults(){
    if(state.screen!=="navigation")return;
    $(".list-heading span").textContent=state.searched?"검색 결과":"추천 목적지";
    $(".list-heading small").textContent=state.results.length+"개";
    const list=$(".results");list.replaceChildren();
    if(state.searching){list.innerHTML='<p class="empty">장소를 찾고 있어요…</p>';return;}
    if(!state.results.length){list.innerHTML='<div class="empty">'+icon("search")+'<p>검색 결과가 없습니다.</p><small>'+(state.mapLive?"다른 장소나 주소를 입력해 주세요.":"데모에서는 서울숲, 코엑스, 카페 등을 검색해 보세요.")+"</small></div>";return;}
    state.results.forEach((place,i)=>{
      const b=document.createElement("button");const selected=state.selected?.id===place.id;
      b.className="place-result"+(selected?" selected":"");
      b.innerHTML='<span class="result-number">'+(selected?icon("check",15):i+1)+'</span><span><strong>'+esc(place.name)+'</strong><small>'+esc(place.address)+'</small><em>'+esc(place.category)+(place.km?" · "+esc(place.km)+" km (예시)":"")+"</em></span>"+icon("chevron-right",15);
      b.onclick=()=>choose(place);list.append(b);
    });
  }
  async function search(value){
    const query=value.trim();if(!query){$(".search-form input")?.focus();return;}
    state.query=query;state.searched=true;state.searching=true;if(state.screen!=="navigation")go("navigation");
    $(".search-form input").value=query;$(".suggestions")?.remove();remember(query);renderResults();const id=++searchId;
    try {
      const results=state.mapLive?await D.maps.search(query,state.position):D.places.filter(p=>[p.name,p.address,p.category].some(v=>v.includes(query)));
      if(id===searchId)state.results=results;
    } catch {if(id===searchId){state.results=[];notify("검색에 실패했습니다. 다시 시도해 주세요.");}}
    finally{if(id===searchId){state.searching=false;renderResults();}}
  }
  async function choose(place){
    state.selected=place;state.route=null;state.routing=true;renderResults();renderRoute();D.maps.update(state);const id=++routeId;
    try {
      let route;
      if(state.mapLive){
        if(!state.config.routes)throw new Error("경로 API 키가 필요합니다. 목적지 위치만 표시합니다.");
        route=(await axios.get("/api/directions",{params:{origin:state.position.lng+","+state.position.lat,destination:place.lng+","+place.lat},timeout:15000})).data;
      } else route={points:[[state.position.lat,state.position.lng],[place.lat,place.lng]],minutes:place.minutes||18,km:place.km||"5.2",demo:true};
      if(id===routeId)state.route=route;
    } catch(error){if(id===routeId)notify(error.message.startsWith("경로")?error.message:"경로를 불러오지 못했습니다. 다시 시도해 주세요.");}
    finally{if(id===routeId){state.routing=false;renderRoute();D.maps.update(state);}}
  }
  function renderRoute(){
    const shell=$(".map-shell");if(!shell)return;
    $(".route-card")?.remove();const visible=state.screen==="navigation"&&state.selected;
    shell.classList.toggle("route-visible",Boolean(visible));$(".map-location").hidden=Boolean(visible);
    if(!visible)return;
    const fragment=clone("route");const card=$(".route-card",fragment);
    $(".route-top small",card).textContent=state.routing?"경로 탐색 중":state.route?.demo?"데모 경로 미리보기":"목적지";
    $(".route-top strong",card).textContent=state.selected.name;
    const details=$(".route-details",card);details.hidden=!state.route;
    if(state.route)details.innerHTML="<strong>"+esc(state.route.minutes)+"<small>분</small></strong><span>"+esc(state.route.km)+" km</span><span>"+(state.route.demo?"예시 경로 · 실제 주행용 아님":"예상 소요 시간")+"</span>";
    $("[aria-label='경로 닫기']",card).onclick=()=>{++routeId;state.selected=null;state.route=null;state.routing=false;renderRoute();renderResults();D.maps.update(state);};
    shell.append(fragment);
  }
  function changeZoom(amount){
    state.zoom=Math.min(1.8,Math.max(.8,Math.round((state.zoom+amount)*10)/10));
    if($("[aria-label='지도 확대']"))$("[aria-label='지도 확대']").disabled=state.zoom>=1.8;
    if($("[aria-label='지도 축소']"))$("[aria-label='지도 축소']").disabled=state.zoom<=.8;
    if($(".map-scale"))$(".map-scale").innerHTML=Math.round(500/state.zoom)+" m<i></i>";
    D.maps.zoom(state);
  }
  function locate(){
    if(!navigator.geolocation){notify("위치 정보를 지원하지 않는 브라우저입니다.");return;}
    state.locationBusy=true;const button=$("[aria-label='현재 위치로 이동']");if(button)button.disabled=true;
    navigator.geolocation.getCurrentPosition(p=>{
      ++routeId;state.route=null;state.routing=false;state.position={lat:p.coords.latitude,lng:p.coords.longitude};state.located=true;
      finish();renderRoute();D.maps.update(state);D.maps.center(state.position);updateHeader();loadWeather();notify("현재 위치를 업데이트했습니다.");
    },()=>{finish();notify("위치 권한을 확인해 주세요. 기본 위치는 서울 강남입니다.");},{timeout:10000,maximumAge:60000});
    function finish(){state.locationBusy=false;const current=$("[aria-label='현재 위치로 이동']");if(current)current.disabled=false;}
  }
  function bindWeather(){
    $$(".day-tabs button").forEach((b,i)=>b.onclick=()=>{state.day=i;renderForecasts();});
    $("[aria-label='날씨 카드 스타일 변경']").onclick=()=>{state.compact=!state.compact;renderForecasts();};
    $("[aria-label='날씨 스크롤 방향 전환']").onclick=()=>{state.vertical=!state.vertical;renderForecasts();};
    renderForecasts();updateWeatherSummary();
  }
  function updateWeatherSummary(){
    if(state.screen!=="weather")return;const f=state.forecasts[0];
    $(".weather-summary .eyebrow").textContent=state.weatherLive?"가장 가까운 예보":"오늘의 날씨 · 데모";
    $(".big-temperature").innerHTML=esc(f.temp)+"<span>°</span>"+weatherIcon(f.kind,86);
    $(".weather-summary h3").innerHTML=esc(f.description)+"<span>당신의 다음 여정을 준비하세요</span>";
    const values=$$(".weather-stats strong");values[0].innerHTML=esc(f.humidity)+"<small>%</small>";values[1].innerHTML=esc(f.wind)+"<small>m/s</small>";
    $(".forecast-source").innerHTML=(state.weatherLive?"OpenWeatherMap · 5일 / 3시간 단위 예보":"데모 예보 · 실제 날씨 정보가 아닙니다")+"<span>한국 표준시 (KST)</span>";
  }
  function renderForecasts(){
    if(state.screen!=="weather")return;
    const list=$(".forecast-list");list.className="forecast-list"+(state.vertical?" vertical":"")+(state.compact?" compact":"");
    list.replaceChildren();
    state.forecasts.slice(state.day*8,state.day*8+8).forEach((f,i)=>{
      const card=document.createElement("article");card.className="forecast-card"+(i===0&&state.day===0?" first":"");
      const date=new Date(f.time);const label=date.toLocaleDateString("ko-KR",{month:"numeric",day:"numeric",timeZone:"Asia/Seoul"})+" · "+date.toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit",hour12:false,timeZone:"Asia/Seoul"});
      card.innerHTML="<span>"+esc(label)+"</span>"+weatherIcon(f.kind,38)+"<strong>"+esc(f.temp)+"°</strong><p>"+esc(f.description)+'</p><div><span>'+icon("droplets",14)+esc(f.humidity)+"%</span><span>"+icon("wind",14)+esc(f.wind)+" m/s</span></div>";
      list.append(card);
    });
    $$(".day-tabs button").forEach((b,i)=>{b.classList.toggle("active",i===state.day);b.setAttribute("aria-pressed",String(i===state.day));});
    const style=$("[aria-label='날씨 카드 스타일 변경']"),direction=$("[aria-label='날씨 스크롤 방향 전환']");
    style.setAttribute("aria-pressed",String(state.compact));$("span",style).textContent=state.compact?"기본 카드":"간결한 카드";
    direction.setAttribute("aria-pressed",String(state.vertical));direction.innerHTML=icon(state.vertical?"grid-2x2":"list",18)+"<span>"+(state.vertical?"가로 보기":"세로 보기")+"</span>";
    list.scrollTo(0,0);
  }
  async function loadWeather(){
    if(!state.config.weather)return;
    const id=++weatherId;state.weatherLive=false;
    try {
      const {data}=await axios.get("/api/weather",{params:state.position,timeout:15000});
      if(id===weatherId){state.forecasts=data.list;state.weatherLive=true;}
    } catch {if(id===weatherId){state.forecasts=D.forecastDemo();notify("날씨 연결에 실패했습니다. 예시 예보를 표시합니다.");}}
    if(id===weatherId){updateHeader();updateWeatherSummary();renderForecasts();}
  }

  function openSettings(){
    if($(".modal-backdrop"))return;settingsReturn=document.activeElement;
    document.body.append(clone("settings"));const backdrop=$(".modal-backdrop"),dialog=$(".settings-modal",backdrop);
    function close(){backdrop.remove();settingsReturn?.focus();}
    $("[aria-label='설정 닫기']",dialog).onclick=close;
    backdrop.onclick=e=>{if(e.target===backdrop)close();};
    dialog.onkeydown=e=>{
      if(e.key==="Escape")close();
      if(e.key==="Tab"){const items=$$("button,input",dialog),first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
    };
    const input=$(".setting-label input",dialog);input.value=state.profile;
    input.oninput=()=>{state.profile=input.value.slice(0,12);save("aura-profile",state.profile);updateHeader();};
    const colors=["#8bddd0","#a6b7ff","#f1c779"];
    $$(".color-options button",dialog).forEach((b,i)=>{
      b.setAttribute("aria-pressed",String(state.accent===colors[i]));b.innerHTML=state.accent===colors[i]?icon("check",16):"";
      b.onclick=()=>{state.accent=colors[i];$(".cockpit").style.setProperty("--accent",state.accent);$$(".color-options button",dialog).forEach((button,j)=>{button.setAttribute("aria-pressed",String(i===j));button.innerHTML=i===j?icon("check",16):"";});D.maps.update(state);};
    });
    const toggle=$(".toggle",dialog);toggle.classList.toggle("on",state.thick);toggle.setAttribute("aria-pressed",String(state.thick));
    toggle.onclick=()=>{state.thick=!state.thick;toggle.classList.toggle("on",state.thick);toggle.setAttribute("aria-pressed",String(state.thick));D.maps.update(state);};
    const statuses=$$(".integration-status b",dialog);statuses[0].textContent=state.mapLive?"연결됨":"키 설정 필요";statuses[1].textContent=state.config.routes?"키 설정됨":"키 설정 필요";statuses[2].textContent=state.weatherLive?"연결됨":state.config.weather?"연결 확인 중":"키 설정 필요";
    $(".clear-history",dialog).onclick=()=>{state.history=[];save("aura-history","[]");renderRecent();$(".suggestions")?.remove();notify("검색 기록을 삭제했습니다.");};
    $("[aria-label='설정 닫기']",dialog).focus();
  }

  $$(".bottom-bar nav button").forEach((button,i)=>button.onclick=()=>go(["home","navigation","weather"][i]));
  $("[aria-label='설정']").onclick=openSettings;
  go("home");updateClock();setInterval(updateClock,1000);
  // HTML 파일을 직접 연 경우 네트워크 요청 없이 데모가 실행됩니다.
  if(location.protocol!=="file:"){
    axios.get("/api/config",{timeout:10000}).then(({data})=>{
      state.config={mapsKey:typeof data.mapsKey==="string"?data.mapsKey:"",routes:!!data.routes,weather:!!data.weather};
      if(state.config.mapsKey&&state.screen!=="weather")go(state.screen);
      loadWeather();
    }).catch(()=>notify("데모 모드입니다. 실제 API 연결은 node server.mjs로 실행해 주세요."));
  }
})();


