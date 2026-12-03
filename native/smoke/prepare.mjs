import {build} from "esbuild";import fs from "node:fs/promises";import path from "node:path";import {fileURLToPath} from "node:url";
const here=path.dirname(fileURLToPath(import.meta.url)),dest=path.join(here,"../www"),html=path.join(dest,"index.html");
if(process.env.CMF_SMOKE_ONLY!=="1")throw Error("Smoke instrumentation is CI-only");
const raw=await fs.readFile(html,"utf8");if(!raw.includes("native-bridge.js")||raw.includes("native-smoke.js"))throw Error("Expected fresh native bundle");
await build({entryPoints:[path.join(here,"runtime.mjs")],bundle:true,format:"iife",platform:"browser",target:["ios15","chrome100"],outfile:path.join(dest,"native-smoke.js"),minify:true});
await fs.writeFile(html,raw.replace("</body>",'<script src="./native-smoke.js"></script>\n</body>'));
