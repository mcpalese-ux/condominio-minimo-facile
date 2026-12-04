// Disposable emulator-only HTTPS fixture. Never deploy this file.
// No Google calls, no production keys, no accounting data.
import {createServer} from "node:https";
import {generateKeyPairSync,randomBytes,timingSafeEqual} from "node:crypto";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {join} from "node:path";
import {createRegistry} from "../../native/validator/play-validator.mjs";
import {createProtocol} from "../../native/validator/protocol.mjs";
import {createSyntheticPlay,syntheticAcknowledgedLookup} from "../../native/validator/synthetic-play.mjs";

if(process.env.GITHUB_ACTIONS!=="true"||process.env.CMF_TEST_ONLY!=="1")throw Error("CI fixture only");
const [mode,dir]=process.argv.slice(2);
if(!dir||!["init","serve"].includes(mode))throw Error("fixture arguments");
const owner="a".repeat(64);
const fixture=join(dir,"fixture.json");
if(mode==="init"){
 mkdirSync(dir,{recursive:true});
 const issuer=generateKeyPairSync("rsa",{modulusLength:2048});
 writeFileSync(join(dir,"issuer.pem"),issuer.privateKey.export({format:"pem",type:"pkcs8"}),{mode:0o600,flag:"wx"});
 writeFileSync(fixture,JSON.stringify({owner,bearer:randomBytes(32).toString("base64url"),issuer:issuer.publicKey.export({format:"der",type:"spki"}).toString("base64")}),{mode:0o600,flag:"wx"});
 process.exit(0);
}
const cfg=JSON.parse(readFileSync(fixture,"utf8"));
const privateKey=readFileSync(join(dir,"issuer.pem"));
const store=createSyntheticPlay(),registry=createRegistry(":memory:");
const goodAuth=value=>{
 const expected=Buffer.from("Bearer "+cfg.bearer),actual=Buffer.from(value||"");
 return actual.length===expected.length&&timingSafeEqual(actual,expected);
};
const protocol=createProtocol({path:":memory:",authenticate:async auth=>goodAuth(auth)?owner:null,
 lookup:syntheticAcknowledgedLookup({store,owner}),registry,privateKey});
const reply=(res,code,obj)=>{res.writeHead(code,{"Content-Type":"application/json","Cache-Control":"no-store"});res.end(JSON.stringify(obj))};
const server=createServer({key:readFileSync(join(dir,"tls.key")),cert:readFileSync(join(dir,"tls.crt")),minVersion:"TLSv1.2"},async(req,res)=>{
 if(req.method!=="POST"||!goodAuth(req.headers.authorization)){reply(res,401,{error:"unauthorized"});return}
 try{
  let size=0;const chunks=[];
  for await(const chunk of req){size+=chunk.length;if(size>16384){reply(res,413,{error:"too large"});return}chunks.push(chunk)}
  const data=JSON.parse(Buffer.concat(chunks).toString("utf8"));
  let result;
  switch(req.url){
   case "/challenge":result=await protocol.challenge(req.headers.authorization,data);break;
   case "/redeem":result=await protocol.redeem(req.headers.authorization,data);break;
   case "/fixture/begin":result={token:store.begin(owner)};break;
   case "/fixture/complete":store.complete(data.token);result={ok:true};break;
   case "/fixture/revoke":store.revoke(data.token);result={ok:true};break;
   case "/fixture/count":result={acknowledgements:store.acknowledgements};break;
   default:reply(res,404,{error:"not found"});return;
  }
  reply(res,200,result);
 }catch{reply(res,400,{error:"fixture rejected"})}
});
server.requestTimeout=15000;
server.listen(18765,"127.0.0.1",()=>{console.log("Synthetic validator listening on loopback only")});
process.on("SIGTERM",()=>server.close(()=>{protocol.close();registry.close();process.exit(0)}));
