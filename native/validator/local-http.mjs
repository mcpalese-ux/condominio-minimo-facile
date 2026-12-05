// Local HTTP adapter; no public bind option, no external Google API, no real payments.
import {createServer} from "node:http";
import {createTestValidatorHost} from "./host-config.mjs";
import {createGoogleIdentityAdapter,createLicenseSessions} from "./google-identity.mjs";
import {createSyntheticIdentityClient,createFixtureStore,TEST_AUDIENCE} from "./local-identity-fixture.mjs";
const MAX=16384;
const reply=(res,status,data)=>{
 res.writeHead(status,{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff","referrer-policy":"no-referrer"});res.end(JSON.stringify(data));
};
async function readBody(req){
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"]||"")||Number(req.headers["content-length"]||0)>MAX)throw Error("invalid body");
 const parts=[];let n=0;
 for await(const chunk of req){n+=chunk.length;if(n>MAX)throw Error("body limit");parts.push(chunk);}
 const obj=JSON.parse(Buffer.concat(parts).toString("utf8"));
 if(!obj||typeof obj!=="object"||Array.isArray(obj))throw Error("invalid body");
 return obj;
}
export function createLocalValidator({mode,dataDirectory,vaultKey,issuerPrivateKey,fixture,clock=Date.now}){
 if(mode!=="test-only"||fixture?.mode!=="test-only"||fixture.audience!==TEST_AUDIENCE)throw Error("production disabled");
 const client=createSyntheticIdentityClient(fixture.identityPublicJwk);
 const identity=createGoogleIdentityAdapter({client,audience:TEST_AUDIENCE,clock});
 const sessions=createLicenseSessions({verifyIdentity:identity,clock});
 const host=createTestValidatorHost({mode,dataDirectory,vaultKey,issuerPrivateKey,verifyBearer:sessions.verifyBearer,...createFixtureStore(fixture),clock});
 let minute=-1,count=0,closing=false,active=new Set();
 const server=createServer((req,res)=>{
  const task=(async()=>{
   try{
    if(closing){reply(res,503,{error:"unavailable"});return;}
    const now=Math.floor(clock()/60000);if(now!==minute){minute=now;count=0;}
    if(++count>240){reply(res,429,{error:"rate limit"});return;}
    if(req.method!=="POST"||!["/identity/nonce","/identity/exchange","/identity/logout","/challenge","/redeem"].includes(req.url)){reply(res,404,{error:"not found"});return;}
    const body=await readBody(req);
    if(req.url==="/identity/nonce"){
     if(Object.keys(body).length)throw Error("unexpected input");
     reply(res,200,sessions.nonce());return;
    }
    if(req.url==="/identity/exchange"){
     if(Object.keys(body).length!==2||typeof body.idToken!=="string"||typeof body.nonce!=="string")throw Error("unexpected input");
     try{reply(res,200,await sessions.exchange(body.idToken,body.nonce));}catch{reply(res,401,{error:"identity rejected"});}
     return;
    }
    if(req.url==="/identity/logout"){
     if(Object.keys(body).length)throw Error("unexpected input");
     const bearer=/^Bearer ([A-Za-z0-9_-]{43})$/.exec(req.headers.authorization||"");
     if(!bearer||!sessions.verifyBearer(bearer[1])){reply(res,401,{error:"unauthorized"});return;}
     sessions.logout(bearer[1]);reply(res,200,{ok:true});return;
    }
    const request=new Request("http://127.0.0.1"+req.url,{method:"POST",headers:{"content-type":"application/json",authorization:req.headers.authorization||""},body:JSON.stringify(body)});
    const result=await host.handle(request);
    reply(res,result.status,await result.json());
   }catch{if(!res.headersSent&&!res.destroyed)reply(res,400,{error:"request rejected"});}
  })();
  active.add(task);task.finally(()=>active.delete(task));
 });
 server.requestTimeout=15000;server.headersTimeout=5000;server.keepAliveTimeout=3000;server.maxHeadersCount=32;server.maxConnections=32;
 server.on("clientError",(_err,socket)=>socket.destroy());
 return {
  // 0 is only used by local integration tests, never a configurable public address.
  listen(port=18766){return new Promise((resolve,reject)=>{
   if(![0,18766].includes(port)){reject(Error("local port only"));return;}
   server.once("error",reject);server.listen(port,"127.0.0.1",()=>{server.removeListener("error",reject);resolve(server.address());});
  });},
  async reconcileBatch(options){if(closing)throw Error("closed");return host.reconcileBatch(options);},
  async close(){
   if(closing)return;closing=true;
   if(server.listening)await new Promise(resolve=>server.close(resolve));
   await Promise.allSettled([...active]);sessions.close();await host.close();
  }
 };
}
