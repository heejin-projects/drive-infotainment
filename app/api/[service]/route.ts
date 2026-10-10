import { env } from "cloudflare:workers";
import axios from "axios";
export const dynamic="force-dynamic";
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
function coordinate(value:string|null){if(!value)return null;const parts=value.split(",");if(parts.length!==2||parts.some(p=>!p.trim()))return null;const [lng,lat]=parts.map(Number);return Number.isFinite(lng)&&Number.isFinite(lat)&&Math.abs(lng)<=180&&Math.abs(lat)<=90?lng+","+lat:null;}
export async function GET(request:Request){
 const url=new URL(request.url),name=url.pathname.split("/").pop();
 const secrets=env as unknown as Record<string,string|undefined>;
 const mapsKey=secrets.KAKAO_MAPS_JAVASCRIPT_KEY||process.env.KAKAO_MAPS_JAVASCRIPT_KEY;
 const routeKey=secrets.KAKAO_MOBILITY_REST_KEY||process.env.KAKAO_MOBILITY_REST_KEY;
 const weatherKey=secrets.OPENWEATHER_API_KEY||process.env.OPENWEATHER_API_KEY;
 if(name==="config")return json({mapsKey:mapsKey||"",routes:!!routeKey,weather:!!weatherKey});
 if(name==="weather"){
  const rawLat=url.searchParams.get("lat"),rawLng=url.searchParams.get("lng");
  if(!rawLat||!rawLng||!coordinate(rawLng+","+rawLat))return json({error:"올바른 좌표가 필요합니다."},400);
  if(!weatherKey)return json({error:"날씨 API 키를 설정해 주세요."},503);
  try{const {data}=await axios.get("https://api.openweathermap.org/data/2.5/forecast",{adapter:"fetch",params:{lat:Number(rawLat),lon:Number(rawLng),appid:weatherKey,units:"metric",lang:"kr"},timeout:12000});
   if(!Array.isArray(data.list)||!data.list.length)return json({error:"날씨 응답이 비어 있습니다."},502);
   return json({list:data.list.map((f:any)=>({time:f.dt*1000,temp:Math.round(f.main.temp),humidity:f.main.humidity,wind:Math.round(f.wind.speed*10)/10,kind:f.weather[0].id<600?"rain":f.weather[0].id===800?"sun":"cloud",description:f.weather[0].description}))});
  }catch{return json({error:"날씨 서비스에 연결할 수 없습니다. API 권한과 키를 확인해 주세요."},502);}
 }
 if(name==="directions"){
  const origin=coordinate(url.searchParams.get("origin")),destination=coordinate(url.searchParams.get("destination"));
  if(!origin||!destination)return json({error:"출발지와 목적지 좌표가 필요합니다."},400);
  if(!routeKey)return json({error:"길찾기 API 키를 설정해 주세요."},503);
  try{const {data}=await axios.get("https://apis-navi.kakaomobility.com/v1/directions",{adapter:"fetch",params:{origin,destination,priority:"RECOMMEND",summary:false},headers:{Authorization:"KakaoAK "+routeKey},timeout:12000});
   const route=data.routes?.[0];if(!route||route.result_code!==0)return json({error:"이 목적지까지의 자동차 경로를 찾지 못했습니다."},422);
   const points:[number,number][]=[];for(const section of route.sections||[])for(const road of section.roads||[])for(let i=0;i+1<road.vertexes.length;i+=2)points.push([road.vertexes[i+1],road.vertexes[i]]);
   if(points.length<2)return json({error:"경로 정보가 없습니다."},502);
   return json({points,minutes:Math.max(1,Math.round(route.summary.duration/60)),km:(route.summary.distance/1000).toFixed(1),demo:false});
  }catch{return json({error:"길찾기 서비스에 연결할 수 없습니다. API 권한과 키를 확인해 주세요."},502);}
 }
 return json({error:"찾을 수 없는 서비스입니다."},404);
}

