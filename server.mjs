import http from "node:http";
import {readFile} from "node:fs/promises";
import {handleAPI} from "./server/api.mjs";
import {handleChat} from "./server/chat-api.mjs";
const root=new URL("./",import.meta.url);
// Production serves the build output only; API keys stay in the Node process.
const dev=process.argv.includes('--dev');
const vite=dev?await (await import('vite')).createServer({server:{middlewareMode:true,fs:{deny:['**/.env*','**/.dev.vars*','**/.git/**','**/server/**','**/server.mjs','**/docs/**','**/supabase/**']}},appType:'spa'}):null;
const distRoot=new URL('./dist/',import.meta.url);
const types={jpg:"image/jpeg",cjs:"text/javascript; charset=utf-8",txt:"text/plain; charset=utf-8",html:"text/html; charset=utf-8",css:"text/css; charset=utf-8",js:"text/javascript; charset=utf-8",svg:"image/svg+xml"};
const keys=["KAKAO_MAPS_JAVASCRIPT_KEY","KAKAO_MOBILITY_REST_KEY","OPENWEATHER_API_KEY","GEMINI_API_KEY","GEMINI_MODEL","VITE_SUPABASE_URL","VITE_SUPABASE_PUBLISHABLE_KEY"];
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
    if(url.pathname==="/api/chat"){
      // Reject cross-origin requests and DNS-rebinding hostnames before using the key.
      const hosts=["127.0.0.1:"+port,"localhost:"+port];
      if(!hosts.includes(req.headers.host)||req.headers.origin&&req.headers.origin!=="http://"+req.headers.host){res.writeHead(403);res.end();return;}
      let chunks=[],size=0;
      for await(const chunk of req){size+=chunk.length;if(size>240000){res.writeHead(413);res.end();return;}chunks.push(chunk);}
      const body=Buffer.concat(chunks).toString("utf8");
      const result=await handleChat(new Request(url,{method:req.method,headers:req.headers,...(!["GET","HEAD"].includes(req.method)?{body}: {})}),env);
      res.writeHead(result.status,Object.fromEntries(result.headers));res.end(await result.text());return;
    }
    if(url.pathname.startsWith("/api/")){
      const result=await handleAPI(new Request(url,{method:req.method}),env);
      res.writeHead(result.status,Object.fromEntries(result.headers));res.end(await result.text());return;
    }
    if(!["GET","HEAD"].includes(req.method)){res.writeHead(405);res.end();return;}
    if(vite){vite.middlewares(req,res,()=>{res.writeHead(404);res.end();});return;}
    const path=decodeURIComponent(url.pathname);
    const filename=path==='/'?'index.html':path.slice(1);
    if(!/^[a-zA-Z0-9][a-zA-Z0-9_./-]*$/.test(filename)||filename.split('/').some(part=>part==='..'||part.startsWith('.'))){res.writeHead(404);res.end();return;}
    if(!filename){res.writeHead(404,{"Content-Type":"text/plain; charset=utf-8"});res.end("페이지를 찾을 수 없습니다.");return;}
    let content;
    try{content=await readFile(new URL(filename,distRoot));}catch(error){if(error.code==='ENOENT'||error.code==='EISDIR'){res.writeHead(404);res.end('페이지를 찾을 수 없습니다.');return;}throw error;}
    res.writeHead(200,{"Content-Type":types[filename.split(".").pop()]||"application/octet-stream","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});
    res.end(req.method==="HEAD"?undefined:content);
  }catch{res.writeHead(500,{"Content-Type":"text/plain; charset=utf-8"});res.end("요청을 처리하지 못했습니다.");}
});
server.listen(port,"127.0.0.1",()=>console.log("AURA DRIVE: http://127.0.0.1:"+port+"\n종료: Ctrl+C | Vue 3 · "+(dev?'개발 모드':'빌드 실행')));
server.on("error",error=>{console.error(error.code==="EADDRINUSE"?"포트가 사용 중입니다. 기존 서버를 종료하거나 PORT를 변경해 주세요.":error.message);process.exitCode=1;});

