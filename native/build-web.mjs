import {build} from "esbuild";import fs from "node:fs/promises";import path from "node:path";import {fileURLToPath} from "node:url";import {adaptNative} from "./adapt-native.mjs";
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.dirname(here),dest=path.join(here,"www");
await fs.rm(dest,{recursive:true,force:true});await fs.mkdir(dest,{recursive:true});
const files=["presentazione.html","privacy.html","condizioni.html","assistenza.html","info.css","manifest.webmanifest","icons"];
for(const f of files)await fs.cp(path.join(root,f),path.join(dest,f),{recursive:true});
await fs.writeFile(path.join(dest,"index.html"),adaptNative(await fs.readFile(path.join(root,"index.html"),"utf8")));
await build({entryPoints:[path.join(here,"bridge.mjs")],bundle:true,format:"iife",globalName:"CMFNative",platform:"browser",target:["ios15","chrome100"],outfile:path.join(dest,"native-bridge.js"),legalComments:"linked",minify:true});
console.log("Native assets built; PWA sources unchanged.");
