import Drive from './registry.js';
/* 지도 표시를 담당합니다. React나 별도 렌더링 라이브러리를 사용하지 않습니다. */
(() => {
  const D = Drive;
  const svgNS = "http://www.w3.org/2000/svg";
  let map = null, overlays = [], resize = null, sdkPromise = null;

  function svg(tag, attrs, text) {
    const node = document.createElementNS(svgNS, tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function cleanup() {
    resize?.disconnect();
    overlays.forEach(item => item.setMap(null));
    overlays = [];
    map = null;
  }

  function demo(state) {
    const node = document.querySelector(".demo-map");
    if (!node) return;
    const group = node.querySelector(":scope > g");
    node.querySelector("[data-route]")?.remove();
    group.setAttribute("transform", "translate(400 235) scale(" + state.zoom + ") translate(-400 -235)");
    node.querySelectorAll("[fill='#8bddd0'],[data-accent]").forEach(el => {
      el.setAttribute("fill", state.routeColor);
      el.setAttribute("data-accent", "");
    });
    node.querySelectorAll("[stroke='#8bddd0'],[data-accent-stroke]").forEach(el => {
      el.setAttribute("stroke", state.routeColor);
      el.setAttribute("data-accent-stroke", "");
    });
    const points = {"1":[496,93],"2":[666,377],"3":[188,326],"4":[630,95],"5":[143,67],"6":[320,225],"7":[404,410]};
    const point = state.selected && points[state.selected.id];
    node.setAttribute("viewBox", "0 0 800 470");
    node.setAttribute("preserveAspectRatio", "xMidYMid slice");
    if (!state.route || !point) return;
    const layer = svg("g", {"data-route":""});
    const d = "M452 291 L416 291 L416 232 L" + point[0] + " 232 L" + point.join(" ");
    layer.append(svg("path", {d,fill:"none",stroke:"#132c32","stroke-width":state.thick?16:12,"stroke-linejoin":"round"}));
    layer.append(svg("path", {d,fill:"none",stroke:state.routeColor,"stroke-width":state.thick?9:6,"stroke-linejoin":"round","stroke-linecap":"round"}));
    layer.append(svg("circle", {cx:point[0],cy:point[1],r:12,fill:state.routeColor}));
    layer.append(svg("circle", {cx:point[0],cy:point[1],r:5,fill:"#183238"}));
    layer.append(svg("text", {x:point[0],y:point[1]-23,fill:"#e5f7f3","font-size":13,"text-anchor":"middle"},state.selected.name));
    group.append(layer);
    // 경로 카드에 출발지와 도착지가 가려지지 않도록 두 지점을 맞춥니다.
    if (state.screen === "navigation") {
      group.removeAttribute("transform");
      const x=Math.min(point[0],416)-75, y=Math.min(point[1],232)-60;
      node.setAttribute("viewBox",[x,y,Math.max(point[0],452)-x+75,Math.max(point[1],291)-y+55].join(" "));
      node.setAttribute("preserveAspectRatio","xMidYMid meet");
    }
  }

  function loadSDK(key) {
    if (sdkPromise) return sdkPromise;
    sdkPromise = new Promise((resolve,reject) => {
      if (window.kakao?.maps?.Map) {resolve(window.kakao);return;}
      const script=document.createElement("script");
      const timer=setTimeout(()=>reject(new Error("지도 로딩 시간이 초과되었습니다.")),15000);
      script.src="https://dapi.kakao.com/v2/maps/sdk.js?autoload=false&libraries=services&appkey="+encodeURIComponent(key);
      script.onload=()=>{
        if (!window.kakao?.maps) {clearTimeout(timer);reject(new Error("지도 SDK 오류"));return;}
        window.kakao.maps.load(()=>{clearTimeout(timer);resolve(window.kakao);});
      };
      script.onerror=()=>{clearTimeout(timer);reject(new Error("지도 연결 오류"));};
      document.head.appendChild(script);
    });
    return sdkPromise;
  }

  async function mount(state, onReady, onError) {
    cleanup();
    demo(state);
    if (!state.config.mapsKey) return;
    const surface=document.querySelector(".map-surface");
    if (!surface) return;
    try {
      const k=await loadSDK(state.config.mapsKey);
      if (!surface.isConnected || surface !== document.querySelector(".map-surface")) return;
      const el=document.createElement("div");
      el.className="live-map";el.setAttribute("aria-label","카카오 지도");surface.append(el);
      map=new k.maps.Map(el,{center:new k.maps.LatLng(state.position.lat,state.position.lng),level:5});
      resize=new ResizeObserver(()=>map?.relayout());resize.observe(el);
      onReady();update(state);
    } catch(error) {if(surface.isConnected)onError(error);}
  }

  function update(state) {
    document.querySelector(".map-shell")?.style.setProperty("--route-accent",state.routeColor);
    demo(state);
    if (!map) return;
    const k=window.kakao;
    overlays.forEach(item=>item.setMap(null));overlays=[];
    const origin=new k.maps.LatLng(state.position.lat,state.position.lng);
    overlays.push(new k.maps.CustomOverlay({position:origin,map,content:'<div class="live-location" role="img" aria-label="출발지" title="출발지"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" style="display:block"><path d="M9 2 17 16H1Z" fill="currentColor"/></svg></div>'}));
    if (!state.selected) {map.setCenter(origin);return;}
    const destination=new k.maps.LatLng(state.selected.lat,state.selected.lng);
    overlays.push(new k.maps.CustomOverlay({position:destination,map,content:'<div class="live-location" role="img" aria-label="도착지" title="도착지"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" style="display:block"><path d="M9 2 17 16H1Z" fill="currentColor"/></svg></div>'}));
    if (state.route && !state.route.demo) {
      const path=state.route.points.map(p=>new k.maps.LatLng(p[0],p[1]));
      overlays.push(new k.maps.Polyline({path,map,strokeColor:state.routeColor,strokeWeight:state.thick?9:6,strokeOpacity:.95}));
      const bounds=new k.maps.LatLngBounds();path.forEach(p=>bounds.extend(p));
      map.relayout();map.setBounds(bounds,45,45,45,45);
    } else map.panTo(destination);
  }

  function search(query,position) {
    return new Promise((resolve,reject)=>{
      const k=window.kakao;
      new k.maps.services.Places().keywordSearch(query,(rows,status)=>{
        if(status===k.maps.services.Status.ZERO_RESULT)resolve([]);
        else if(status!==k.maps.services.Status.OK)reject(new Error("장소 검색 실패"));
        else resolve(rows.map(r=>({id:r.id,name:r.place_name,address:r.road_address_name||r.address_name,lat:Number(r.y),lng:Number(r.x),category:r.category_group_name||"장소"})));
      },{location:new k.maps.LatLng(position.lat,position.lng),radius:20000});
    });
  }

  D.maps={mount,update,cleanup,search,zoom(state){demo(state);map?.setLevel(Math.max(1,Math.round(7-state.zoom*2)));},center(position){if(map)map.panTo(new window.kakao.maps.LatLng(position.lat,position.lng));}};
})();

