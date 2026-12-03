"use strict";
const PREFIX="condominio-minimo-facile-shell-",CACHE=PREFIX+"v1.2-rc-commercial1";
const ASSETS=["./","./index.html","./manifest.webmanifest","./presentazione.html","./privacy.html","./condizioni.html","./assistenza.html","./info.css","./icons/icon-192.png","./icons/icon-512.png","./icons/maskable-512.png","./icons/apple-touch-icon.png"];
const urls=ASSETS.map(p=>new URL(p,self.registration.scope).href);
self.addEventListener("install",event=>{event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(urls.map(url=>new Request(url,{cache:"reload"})))})())});
self.addEventListener("activate",event=>{event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);await self.clients.claim()})())});
self.addEventListener("message",event=>{if(event.data?.type==="ACTIVATE_UPDATE")event.waitUntil(self.skipWaiting())});
self.addEventListener("fetch",event=>{const req=event.request,u=new URL(req.url);if(req.method!=="GET"||u.origin!==self.location.origin||!u.href.startsWith(self.registration.scope))return;
if(req.mode==="navigate"&&(u.pathname===new URL(urls[0]).pathname||u.pathname===new URL(urls[1]).pathname)){event.respondWith((async()=>{const cache=await caches.open(CACHE);return await cache.match(urls[0])||await cache.match(urls[1])||fetch(req)})());return}
if(urls.includes(u.href)){event.respondWith((async()=>{const cache=await caches.open(CACHE);return await cache.match(req)||fetch(req)})())}
});
