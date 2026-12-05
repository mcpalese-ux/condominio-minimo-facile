// Executable for explicit local test start only. No fallback or automatic setup.
import {readFileSync} from "node:fs";
import {join} from "node:path";
import {createLocalValidator} from "./local-http.mjs";
const [major,minor]=process.versions.node.split(".").map(Number);
if(major!==22||minor<13)throw Error("Node 22.13+ required");
if(process.env.CMF_MODE!=="test-only"||!process.env.CREDENTIALS_DIRECTORY||!process.env.STATE_DIRECTORY)throw Error("local test service not configured");
const creds=process.env.CREDENTIALS_DIRECTORY;
const service=createLocalValidator({mode:"test-only",dataDirectory:process.env.STATE_DIRECTORY,
 vaultKey:readFileSync(join(creds,"vault.key")),issuerPrivateKey:readFileSync(join(creds,"issuer.pem")),
 fixture:JSON.parse(readFileSync(join(creds,"fixture.json"),"utf8"))});
try{await service.listen();console.log("CMF synthetic test validator listening on 127.0.0.1:18766");}
catch{await service.close();throw Error("local test listener unavailable");}
let stopping=false;
async function stop(){if(stopping)return;stopping=true;await service.close();}
process.on("SIGTERM",()=>{stop().catch(()=>{process.exitCode=1;});});
process.on("SIGINT",()=>{stop().catch(()=>{process.exitCode=1;});});
