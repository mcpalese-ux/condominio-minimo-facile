"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,".."),out=path.resolve(process.argv[2]||"dist-commercial"),appUrl=process.argv[3],siteUrl=process.argv[4];
function origin(raw){const u=new URL(raw);assert.equal(u.protocol,"https:");assert.equal(u.pathname,"/");assert.equal(u.search,"");assert.equal(u.hash,"");assert.ok(!u.username&&!u.password);return u.origin+"/"}
const app=origin(appUrl),site=origin(siteUrl);assert.notEqual(app,site,"Usare origini distinte");assert.ok(out!==root&&!root.startsWith(out+path.sep),"Destinazione non valida");assert.ok(!fs.existsSync(out),"Usare una cartella di destinazione nuova");
const pages=["presentazione.html","privacy.html","condizioni.html","assistenza.html","info.css"],icons=["icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","icons/apple-touch-icon.png"],appFiles=["index.html","service-worker.js","manifest.webmanifest",...pages,...icons];
function write(base,name,content){const p=path.join(out,base,name);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,content)}
for(const f of appFiles)write("app",f,fs.readFileSync(path.join(root,f)));
for(const f of [...pages,icons[0]]){let content=fs.readFileSync(path.join(root,f));if(f.endsWith(".html"))content=content.toString().replaceAll('href="./index.html"','href="'+app+'"');write("site",f,content);if(f==="presentazione.html")write("site","index.html",content)}
const common="/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  X-Frame-Options: DENY\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n";
write("app","_headers",common+"/service-worker.js\n  Cache-Control: no-cache\n/index.html\n  Cache-Control: no-cache\n/\n  Cache-Control: no-cache\n");
write("site","_headers",common);
console.log("Pacchetti di anteprima non pubblicati: "+out+" | "+app+" | "+site);
