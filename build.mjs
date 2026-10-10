/* 배포용 파일 포장만 합니다. HTML/CSS/JS 변환이나 번들러가 없습니다. */
import {readFile,writeFile,mkdir,rm,copyFile} from "node:fs/promises";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("./",import.meta.url)),dist=resolve(root,"dist");
if(!dist.startsWith(resolve(root)+"/")&&!dist.startsWith(resolve(root)+"\\"))throw new Error("Unsafe output path");
await rm(dist,{recursive:true,force:true});
await mkdir(resolve(dist,"server"),{recursive:true});await mkdir(resolve(dist,".openai"),{recursive:true});
const files=["index.html","styles.css","js/data.js","js/maps.js","js/app.js","vendor/axios.min.js","favicon.svg"];
const types={html:"text/html; charset=utf-8",css:"text/css; charset=utf-8",js:"text/javascript; charset=utf-8",svg:"image/svg+xml"};
const assets={};
for(const file of files)assets["/"+file]={type:types[file.split(".").pop()],body:await readFile(resolve(root,file),"utf8")};
assets["/"]=assets["/index.html"];
const api=(await readFile(resolve(root,"api.mjs"),"utf8")).replace("export async function handleAPI","async function handleAPI");
const worker=api+"\nconst assets="+JSON.stringify(assets)+";\nexport default {async fetch(request,env){const url=new URL(request.url);if(url.pathname.startsWith('/api/'))return handleAPI(request,env);if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});const asset=Object.prototype.hasOwnProperty.call(assets,url.pathname)?assets[url.pathname]:null;return asset?new Response(request.method==='HEAD'?null:asset.body,{headers:{'Content-Type':asset.type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}}):new Response('Not found',{status:404});}};\n";
await writeFile(resolve(dist,"server/index.js"),worker);
await copyFile(resolve(root,".openai/hosting.json"),resolve(dist,".openai/hosting.json"));
console.log("배포 패키지 생성 완료: dist/server/index.js (순수 JavaScript)");

