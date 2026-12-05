// Server-side composition for an isolated test host. No listener, scheduler, OAuth,
// store credential, deployment or production activation is provided here.
import {createHash,createCipheriv,createDecipheriv,randomBytes,createPrivateKey} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
import {mkdirSync,lstatSync,openSync,closeSync,constants} from "node:fs";
import {join,isAbsolute} from "node:path";
import {createRegistry,PRODUCT} from "./play-validator.mjs";
import {createProtocol} from "./protocol.mjs";
import {acknowledgedLookup} from "./acknowledged-lookup.mjs";

const hash=x=>createHash("sha256").update(x).digest("hex");
const id=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const tokenOK=x=>typeof x==="string"&&x.startsWith("cmf-test-")&&x.length<=4096;
const aad=(h,o)=>Buffer.from("cmf-test-server-receipt-v1\n"+h+"\n"+o);
const LIMIT=16384;
const configKeys=["mode","dataDirectory","vaultKey","issuerPrivateKey","verifyBearer","lookup","acknowledge","clock"];
function safeDirectory(directory){
 if(typeof directory!=="string"||!isAbsolute(directory))throw Error("private test directory required");
 mkdirSync(directory,{recursive:true,mode:0o700});
 const stat=lstatSync(directory);
 if(!stat.isDirectory()||stat.isSymbolicLink()||(stat.mode&0o077)!==0)throw Error("private test directory permissions required");
 if(typeof process.getuid==="function"&&stat.uid!==process.getuid())throw Error("wrong test directory owner");
}
function dbFile(directory,name){
 const path=join(directory,name);
 const fd=openSync(path,constants.O_CREAT|constants.O_RDWR|constants.O_NOFOLLOW,0o600);
 closeSync(fd);
 const stat=lstatSync(path);
 if(!stat.isFile()||stat.isSymbolicLink()||(stat.mode&0o077)!==0||(typeof process.getuid==="function"&&stat.uid!==process.getuid()))throw Error("private test database required");
 return path;
}
function validateStore(p,token,owner){
 if(!p||p.obfuscatedExternalAccountId!==owner||!id(owner)||
    (p.productId!==undefined&&p.productId!==PRODUCT)||
    (p.purchaseToken!==undefined&&p.purchaseToken!==token)||
    p.purchaseType!==undefined||![0,1,2].includes(p.purchaseState))throw Error("invalid verified receipt");
 if(p.purchaseState===0&&(p.consumptionState!==0||p.quantity!==1||![0,1].includes(p.acknowledgementState)))throw Error("ineligible receipt");
 return p;
}
function openVault(path,key){
 const db=new DatabaseSync(path);
 try{
  db.exec("PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS receipts (hash TEXT PRIMARY KEY, owner TEXT NOT NULL, iv BLOB NOT NULL, tag BLOB NOT NULL, ciphertext BLOB NOT NULL, state INTEGER NOT NULL)");
  const get=db.prepare("SELECT * FROM receipts WHERE hash=?");
  const save=db.prepare("INSERT INTO receipts VALUES (?,?,?,?,?,?) ON CONFLICT(hash) DO UPDATE SET iv=excluded.iv,tag=excluded.tag,ciphertext=excluded.ciphertext,state=excluded.state");
  const page=db.prepare("SELECT * FROM receipts WHERE hash>? ORDER BY hash LIMIT ?");
  function decrypt(row){
   const d=createDecipheriv("aes-256-gcm",key,row.iv);d.setAAD(aad(row.hash,row.owner));d.setAuthTag(row.tag);
   const p=JSON.parse(Buffer.concat([d.update(row.ciphertext),d.final()]).toString("utf8"));
   if(!tokenOK(p.token)||hash(p.token)!==row.hash||p.state!==row.state||![0,1,2].includes(p.state))throw Error("vault integrity failure");
   return {token:p.token,state:p.state,owner:row.owner,hash:row.hash};
  }
  return {
   get(h){const row=get.get(h);return row?decrypt(row):null;},
   put(token,owner,state){
    const h=hash(token),previous=this.get(h);
    if(!tokenOK(token)||!id(owner)||![0,1,2].includes(state))throw Error("invalid vault scope");
    if(previous&&(previous.owner!==owner||(previous.state===1&&state!==1)))throw Error("terminal or mismatched receipt");
    const iv=randomBytes(12),c=createCipheriv("aes-256-gcm",key,iv);c.setAAD(aad(h,owner));
    const ciphertext=Buffer.concat([c.update(JSON.stringify({token,state}),"utf8"),c.final()]);
    save.run(h,owner,iv,c.getAuthTag(),ciphertext,state);
   },
   page(after,limit){return page.all(after,limit).map(decrypt);},
   close(){db.close();}
  };
 }catch(e){db.close();throw e;}
}
// Configuration contract: bearer verifier must resolve an owner derived from an
// independently authenticated identity. Nothing in the request can supply the owner.
// Only synthetic receipt prefixes and explicit test mode are accepted in this build.
export function createTestValidatorHost(config){
 if(!config||typeof config!=="object"||Object.keys(config).some(k=>!configKeys.includes(k))||config.mode!=="test-only")throw Error("production validator activation disabled");
 const {dataDirectory,vaultKey,issuerPrivateKey,verifyBearer,lookup,acknowledge,clock=Date.now}=config;
 if(!Buffer.isBuffer(vaultKey)||vaultKey.length!==32||[verifyBearer,lookup,acknowledge,clock].some(f=>typeof f!=="function"))throw Error("incomplete test host configuration");
 const issuer=issuerPrivateKey?.type==="private"?issuerPrivateKey:createPrivateKey(issuerPrivateKey);
 if(issuer.asymmetricKeyType!=="rsa"||issuer.asymmetricKeyDetails.modulusLength<2048)throw Error("RSA issuer required");
 safeDirectory(dataDirectory);
 const key=Buffer.from(vaultKey);
 let vault,registry,protocol,closed=false;
 const locks=new Map(),rates=new Map();
 let rateWindow=-1,total=0;
 const reply=(status,data)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"}});
 function lock(h,operation){
  const before=locks.get(h)||Promise.resolve();
  const next=before.catch(()=>{}).then(operation);
  locks.set(h,next);
  return next.finally(()=>{if(locks.get(h)===next)locks.delete(h)});
 }
 function rate(owner){
  const window=Math.floor(clock()/60000);
  if(rateWindow!==window){rateWindow=window;total=0;rates.clear();}
  if(owner===null)return ++total<=240;
  const n=(rates.get(owner)||0)+1;rates.set(owner,n);return n<=40;
 }
 async function body(request){
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")||""))throw Error("content type");
  if(Number(request.headers.get("content-length")||0)>LIMIT)throw Error("body size");
  const reader=request.body?.getReader();
  if(!reader)throw Error("missing body");
  let size=0;const chunks=[];
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>LIMIT){await reader.cancel();throw Error("body size");}chunks.push(Buffer.from(value));}}
  finally{reader.releaseLock();}
  const parsed=JSON.parse(Buffer.concat(chunks).toString("utf8"));
  if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))throw Error("invalid body");
  return parsed;
 }
 try{
  vault=openVault(dbFile(dataDirectory,"receipts.sqlite"),key);
  registry=createRegistry(dbFile(dataDirectory,"claims.sqlite"));
  const ackLookup=acknowledgedLookup({
   lookup:async token=>{if(!tokenOK(token))throw Error("synthetic receipts only");return lookup(token);},
   acknowledge:async token=>{if(!tokenOK(token))throw Error("synthetic receipts only");return acknowledge(token);}
  });
  const verified=async(token,owner)=>{
   if(!tokenOK(token)||!id(owner))throw Error("invalid test scope");
   const h=hash(token);
   return lock(h,async()=>{
    const known=vault.get(h);
    if(known&&known.owner!==owner)throw Error("receipt already bound");
    if(known?.state===1){
     registry.revokeKnown(h,owner);
     return {obfuscatedExternalAccountId:owner,productId:PRODUCT,purchaseToken:token,purchaseState:1};
    }
    const p=validateStore(await ackLookup(token,owner),token,owner);
    vault.put(token,owner,p.purchaseState);
    if(p.purchaseState===1)registry.revokeKnown(h,owner);
    return p;
   });
  };
  protocol=createProtocol({path:dbFile(dataDirectory,"challenges.sqlite"),authenticate:async owner=>id(owner)?owner:null,lookup:verified,registry,privateKey:issuer,clock});
  return {
   async handle(request){
    if(closed)return reply(503,{error:"unavailable"});
    if(!rate(null))return reply(429,{error:"rate limit"});
    const url=new URL(request.url);
    if(request.method!=="POST"||url.search||!["/challenge","/redeem"].includes(url.pathname))return reply(404,{error:"not found"});
    const bearer=/^Bearer ([A-Za-z0-9._~+\/-]{1,2048})$/.exec(request.headers.get("authorization")||"");
    let owner;
    try{owner=bearer?await verifyBearer(bearer[1]):null;}catch{return reply(401,{error:"unauthorized"});}
    if(!id(owner))return reply(401,{error:"unauthorized"});
    if(!rate(owner))return reply(429,{error:"rate limit"});
    try{
     const data=await body(request);
     const fields=url.pathname==="/challenge"?["publicKey","token"]:["nonce","publicKey","token","signature"];
     if(Object.keys(data).length!==fields.length||fields.some(k=>typeof data[k]!=="string")||!tokenOK(data.token))throw Error("invalid test request");
     const result=await (url.pathname==="/challenge"?protocol.challenge(owner,data):protocol.redeem(owner,data));
     return reply(200,result);
    }catch{return reply(400,{error:"verification rejected"});}
   },
   // Explicit bounded reconciliation pass, not an HTTP endpoint. Never acknowledge
   // purchases from this pass; read only authoritative status for known receipts.
   // Return counts/cursor only, no raw purchase tokens or owner identities.
   async reconcileBatch({after="",limit=50}={}){
    if(closed||!(after===""||id(after))||!Number.isInteger(limit)||limit<1||limit>100)throw Error("invalid reconciliation batch");
    const rows=vault.page(after,limit),result={checked:0,revoked:0,failed:0,next:rows.length===limit?rows.at(-1).hash:null};
    for(const row of rows){
     try{await lock(row.hash,async()=>{
      const current=vault.get(row.hash);
      if(!current||current.owner!==row.owner)throw Error("missing receipt");
      if(current.state===1){registry.revokeKnown(row.hash,current.owner);return;}
      const p=validateStore(await lookup(current.token),current.token,current.owner);
      if(p.purchaseState===1){
       vault.put(current.token,current.owner,1);registry.revokeKnown(row.hash,current.owner);result.revoked++;
      }
      // A pending/purchased observation cannot reauthorize a revoked token.
      result.checked++;
     });}catch{result.failed++;}
    }
    return result;
   },
   async close(){if(closed)return;closed=true;await Promise.allSettled([...locks.values()]);protocol.close();registry.close();vault.close();key.fill(0);}
  };
 }catch(e){protocol?.close();registry?.close();vault?.close();key.fill(0);throw e;}
}
