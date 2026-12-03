import {build} from "esbuild";import fs from "node:fs/promises";import path from "node:path";import {fileURLToPath} from "node:url";import {adaptNative} from "./adapt-native.mjs";
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.dirname(here),dest=path.join(here,"www");
const edition=process.env.CMF_EDITION||"test";
if(!["test","commercial"].includes(edition))throw Error("Invalid CMF_EDITION");
await fs.rm(dest,{recursive:true,force:true});await fs.mkdir(dest,{recursive:true});
const files=["presentazione.html","privacy.html","condizioni.html","assistenza.html","info.css","manifest.webmanifest","icons"];
for(const f of files)await fs.cp(path.join(root,f),path.join(dest,f),{recursive:true});
let html=adaptNative(await fs.readFile(path.join(root,"index.html"),"utf8"));
if(edition==="commercial"){
 const {commercialHTML}=await import("./commercial-edition.mjs");
 html=commercialHTML(html);
}
await fs.writeFile(path.join(dest,"index.html"),html);
await build({entryPoints:[path.join(here,edition==="commercial"?"commercial-bridge.mjs":"bridge.mjs")],bundle:true,format:"iife",globalName:"CMFNative",platform:"browser",target:["ios15","chrome100"],outfile:path.join(dest,"native-bridge.js"),legalComments:"linked",minify:true});
console.log("Native assets built; PWA sources unchanged.");
