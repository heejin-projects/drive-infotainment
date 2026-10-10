import http from "node:http";
import {readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {handleAPI} from "./api.mjs";
const root=new URL("./",import.meta.url);
const allowed=new Map([
  ["/","index.html"],["/index.html","index.html"],["/styles.css","styles.css"],
  ["/js/data.js","js/data.js"],["/js/maps.js","js/maps.js"],["/js/app.js","js/app.js"],
  ["/vendor/axios.min.js","vendor/axios.min.js"],["/favicon.svg","favicon.svg"]
]);
const types={html:"text/html; charset=utf-8",css:"text/css; charset=utf-8",js:"text/javascript; charset=utf-8",svg:"image/svg+xml"};
const keys=["KAKAO_MAPS_JAVASCRIPT_KEY","KAKAO_MOBILITY_REST_KEY","OPENWEATHER_API_KEY"];
const env={...process.env};
for(const filename of [".env",".dev.vars"]) {
  try {
    const text=await readFile(new URL(filename,root),"utf8");
    for(const line of text.split(/\r?\n/)){
      const match=line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
      if(match&&keys.includes(match[1])&&!env[match[1]])env[match[1]]=match[2].replace(/^(['"])(.*)\1$/,"$2");
    }
  }catch(error){if(error.code!=="ENOENT")throw error;}
}
const port=Number(process.env.PORT||5173);
const server=http.createServer(async(req,res)=>{
  try {
    const url=new URL(req.url,"http://127.0.0.1:"+port);
    if(url.pathname.startsWith("/api/")){
      const result=await handleAPI(new Request(url,{method:req.method}),env);
      res.writeHead(result.status,Object.fromEntries(result.headers));res.end(await result.text());return;
    }
    if(!["GET","HEAD"].includes(req.method)){res.writeHead(405);res.end();return;}
    const filename=allowed.get(url.pathname);
    if(!filename){res.writeHead(404,{"Content-Type":"text/plain; charset=utf-8"});res.end("페이지를 찾을 수 없습니다.");return;}
    const content=await readFile(new URL(filename,root));
    res.writeHead(200,{"Content-Type":types[filename.split(".").pop()]||"application/octet-stream","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});
    res.end(req.method==="HEAD"?undefined:content);
  }catch{res.writeHead(500,{"Content-Type":"text/plain; charset=utf-8"});res.end("요청을 처리하지 못했습니다.");}
});
server.listen(port,"127.0.0.1",()=>console.log("AURA DRIVE: http://127.0.0.1:"+port+"\n종료: Ctrl+C | HTML/CSS/JavaScript · 설치/번들링 불필요"));
server.on("error",error=>{console.error(error.code==="EADDRINUSE"?"포트가 사용 중입니다. 기존 서버를 종료하거나 PORT를 변경해 주세요.":error.message);process.exitCode=1;});

