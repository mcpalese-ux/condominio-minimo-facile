// Disposable runner loopback only. No actual Google calls.
import {createServer} from "node:https";
import {request} from "node:http";
import {generateKeyPairSync,randomBytes} from "node:crypto";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {join} from "node:path";
import {createLocalValidator} from "../../native/validator/local-http.mjs";
import {ownerFromGoogleSubject} from "../../native/validator/google-identity.mjs";
import {TEST_AUDIENCE} from "../../native/validator/local-identity-fixture.mjs";
if(process.env.GITHUB_ACTIONS!=="true"||process.env.CMF_TEST_ONLY!=="1")throw Error("CI fixture only");
const [mode,dir]=process.argv.slice(2);
if(!dir||!["init","serve"].includes(mode))throw Error("fixture arguments");
if(mode==="init"){
 mkdirSync(dir,{recursive:true,mode:0o700});
 const issuer=generateKeyPairSync("rsa",{modulusLength:2048}),identity=generateKeyPairSync("rsa",{modulusLength:2048});
 const subject="cmf-test-"+randomBytes(12).toString("hex"),token="cmf-test-"+randomBytes(12).toString("hex");
 const accounts=[{subject,token},{subject:"cmf-test-"+randomBytes(12).toString("hex"),token:"cmf-test-"+randomBytes(12).toString("hex")}];
 const fixture={mode:"test-only",audience:TEST_AUDIENCE,identityPublicJwk:identity.publicKey.export({format:"jwk"}),accounts};
 const write=(name,data)=>writeFileSync(join(dir,name),data,{mode:0o600,flag:"wx"});
 write("issuer.pem",issuer.privateKey.export({type:"pkcs8",format:"pem"}));
 write("vault.key",randomBytes(32));
 write("server.json",JSON.stringify(fixture));
 write("recovery-fixture.json",JSON.stringify({accounts:accounts.map(a=>({...a,owner:ownerFromGoogleSubject(a.subject)})),audience:TEST_AUDIENCE,issuer:issuer.publicKey.export({type:"spki",format:"der"}).toString("base64"),signer:identity.privateKey.export({type:"pkcs8",format:"der"}).toString("base64")}));
 process.exit(0);
}
const service=createLocalValidator({mode:"test-only",dataDirectory:join(dir,"state"),vaultKey:readFileSync(join(dir,"vault.key")),issuerPrivateKey:readFileSync(join(dir,"issuer.pem")),fixture:JSON.parse(readFileSync(join(dir,"server.json")))});
const addr=await service.listen(0);
const tls=createServer({key:readFileSync(join(dir,"tls.key")),cert:readFileSync(join(dir,"tls.crt")),minVersion:"TLSv1.2"},(req,res)=>{
 if(req.method!=="POST"||!["/identity/nonce","/identity/exchange","/identity/logout","/challenge","/redeem"].includes(req.url)){res.writeHead(404);res.end();return;}
 const upstream=request({hostname:"127.0.0.1",port:addr.port,path:req.url,method:req.method,headers:{"content-type":req.headers["content-type"]||"","authorization":req.headers.authorization||""}},r=>{res.writeHead(r.statusCode,r.headers);r.pipe(res);});
 upstream.setTimeout(15000,()=>upstream.destroy());
 upstream.on("error",()=>{if(!res.headersSent)res.writeHead(502);res.end();});
 req.on("aborted",()=>upstream.destroy());req.pipe(upstream);
});
tls.requestTimeout=15000;
tls.listen(18765,"127.0.0.1",()=>console.log("Synthetic identity TLS fixture ready"));
process.on("SIGTERM",()=>tls.close(async()=>{await service.close();process.exit(0);}));
