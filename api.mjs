/* Node.js와 배포 서버가 공유하는 표준 JavaScript API 핸들러입니다. */
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
function coordinate(value) {
  if(!value)return null;
  const parts=value.split(",");
  if(parts.length!==2||parts.some(p=>!p.trim()))return null;
  const [lng,lat]=parts.map(Number);
  return Number.isFinite(lng)&&Number.isFinite(lat)&&Math.abs(lng)<=180&&Math.abs(lat)<=90?lng+","+lat:null;
}
async function requestJSON(url,options={}) {
  const response=await fetch(url,{...options,signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw new Error("Upstream request failed");
  return response.json();
}
export async function handleAPI(request,env={}) {
  if(request.method!=="GET")return json({error:"GET 요청만 지원합니다."},405);
  const url=new URL(request.url),name=url.pathname.split("/").pop();
  const mapsKey=env.KAKAO_MAPS_JAVASCRIPT_KEY,routeKey=env.KAKAO_MOBILITY_REST_KEY,weatherKey=env.OPENWEATHER_API_KEY;
  if(name==="config")return json({mapsKey:mapsKey||"",routes:!!routeKey,weather:!!weatherKey});
  if(name==="weather"){
    const lat=url.searchParams.get("lat"),lng=url.searchParams.get("lng");
    if(!lat||!lng||!coordinate(lng+","+lat))return json({error:"올바른 좌표가 필요합니다."},400);
    if(!weatherKey)return json({error:"날씨 API 키를 설정해 주세요."},503);
    try {
      const endpoint=new URL("https://api.openweathermap.org/data/2.5/forecast");
      endpoint.search=new URLSearchParams({lat,lon:lng,appid:weatherKey,units:"metric",lang:"kr"}).toString();
      const data=await requestJSON(endpoint);
      if(!Array.isArray(data.list)||!data.list.length)return json({error:"날씨 응답이 비어 있습니다."},502);
      return json({list:data.list.map(f=>({time:f.dt*1000,temp:Math.round(f.main.temp),humidity:f.main.humidity,wind:Math.round(f.wind.speed*10)/10,kind:f.weather[0].id<600?"rain":f.weather[0].id===800?"sun":"cloud",description:f.weather[0].description}))});
    } catch{return json({error:"날씨 서비스에 연결할 수 없습니다. API 권한과 키를 확인해 주세요."},502);}
  }
  if(name==="directions"){
    const origin=coordinate(url.searchParams.get("origin")),destination=coordinate(url.searchParams.get("destination"));
    if(!origin||!destination)return json({error:"출발지와 목적지 좌표가 필요합니다."},400);
    if(!routeKey)return json({error:"길찾기 API 키를 설정해 주세요."},503);
    try {
      const endpoint=new URL("https://apis-navi.kakaomobility.com/v1/directions");
      endpoint.search=new URLSearchParams({origin,destination,priority:"RECOMMEND",summary:"false"}).toString();
      const data=await requestJSON(endpoint,{headers:{Authorization:"KakaoAK "+routeKey}});
      const route=data.routes?.[0];
      if(!route||route.result_code!==0)return json({error:"이 목적지까지의 자동차 경로를 찾지 못했습니다."},422);
      const points=[];
      for(const section of route.sections||[])for(const road of section.roads||[])for(let i=0;i+1<road.vertexes.length;i+=2)points.push([road.vertexes[i+1],road.vertexes[i]]);
      if(points.length<2)return json({error:"경로 정보가 없습니다."},502);
      return json({points,minutes:Math.max(1,Math.round(route.summary.duration/60)),km:(route.summary.distance/1000).toFixed(1),demo:false});
    } catch{return json({error:"길찾기 서비스에 연결할 수 없습니다. API 권한과 키를 확인해 주세요."},502);}
  }
  return json({error:"찾을 수 없는 서비스입니다."},404);
}

