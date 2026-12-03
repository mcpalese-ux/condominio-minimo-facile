import fs from "node:fs";import path from "node:path";import {fileURLToPath} from "node:url";import {execFileSync} from "node:child_process";
const here=path.dirname(fileURLToPath(import.meta.url)),platform=process.argv[2];if(!["ios","android"].includes(platform))throw Error("Specify ios or android");process.chdir(here);
function run(cmd,args){execFileSync(cmd,args,{stdio:"inherit"})}
run(process.execPath,["build-web.mjs"]);const cap=path.join(here,"node_modules","@capacitor","cli","bin","capacitor");
if(!fs.existsSync(platform))run(process.execPath,[cap,"add",platform]);run(process.execPath,[cap,"sync",platform]);
run(process.env.PYTHON||"python3",["prepare-platform.py",platform]);
if(platform==="ios")run("ruby",["add-privacy-resource.rb"]);console.log("Generated "+platform+" project; no signing or distribution performed.");
