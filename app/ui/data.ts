export type Place={id:string;name:string;address:string;lat:number;lng:number;category:string;minutes?:number;km?:string};
export type Forecast={time:number;temp:number;humidity:number;wind:number;kind:string;description:string};
export type Route={points:[number,number][];minutes:number;km:string;demo:boolean};
export const places:Place[]=[
{id:"1",name:"서울숲",address:"서울 성동구 뚝섬로 273",lat:37.5445,lng:127.0374,category:"공원",minutes:18,km:"5.2"},
{id:"2",name:"스타필드 코엑스몰",address:"서울 강남구 영동대로 513",lat:37.5117,lng:127.0592,category:"쇼핑",minutes:12,km:"3.1"},
{id:"3",name:"한강공원 반포",address:"서울 서초구 신반포로11길 40",lat:37.5104,lng:126.9959,category:"공원",minutes:15,km:"4.3"},
{id:"4",name:"블루보틀 성수 카페",address:"서울 성동구 아차산로 7",lat:37.5481,lng:127.0458,category:"카페",minutes:21,km:"6.8"},
{id:"5",name:"서울역",address:"서울 용산구 한강대로 405",lat:37.5547,lng:126.9707,category:"교통",minutes:29,km:"9.4"},
{id:"6",name:"현대 EV 충전소 압구정",address:"서울 강남구 압구정로 165 · 데모 장소",lat:37.527,lng:127.027,category:"충전소",minutes:8,km:"1.8"},
{id:"7",name:"강남역",address:"서울 강남구 강남대로 396",lat:37.4979,lng:127.0276,category:"교통",minutes:14,km:"3.8"}];
export const forecastDemo=(start=Date.now()):Forecast[]=>Array.from({length:40},(_,i)=>({time:start+i*10800000,temp:[22,23,21,19,18,17,19,21][i%8],humidity:[45,43,48,55,59,62,52,47][i%8],wind:Math.round((2.1+i%4*.6)*10)/10,kind:i%8===5?"rain":i%8>2?"cloud":"sun",description:i%8===5?"가벼운 비":i%8>2?"구름 조금":"맑음"}));

