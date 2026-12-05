import {createHash,sign,verify,randomUUID} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
export const PACKAGE="it.condominiominimofacile.app",PRODUCT="cmf_pro_lifetime";
export const MAX_AGE=7*24*60*60*1000;
const digest=x=>createHash("sha256").update(x).digest("hex");
const id=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
export function createRegistry(path){
 const db=new DatabaseSync(path);
 db.exec("CREATE TABLE IF NOT EXISTS claims (token_hash TEXT PRIMARY KEY, owner TEXT NOT NULL, state TEXT NOT NULL)");
 db.exec("CREATE TABLE IF NOT EXISTS issuance (owner TEXT NOT NULL, device TEXT NOT NULL, seq INTEGER NOT NULL, PRIMARY KEY(owner,device))");
 const advance=db.prepare("INSERT INTO issuance VALUES (?,?,1) ON CONFLICT(owner,device) DO UPDATE SET seq=seq+1 RETURNING seq");
 const get=db.prepare("SELECT owner,state FROM claims WHERE token_hash=?");
 const insert=db.prepare("INSERT INTO claims VALUES (?,?,?) ON CONFLICT(token_hash) DO UPDATE SET state=excluded.state");
 return {close:()=>db.close(),revokeKnown(hash,owner){
  if(!id(hash)||!id(owner))throw Error("invalid receipt scope");
  db.exec("BEGIN IMMEDIATE");
  try{
   const row=get.get(hash);
   if(row&&row.owner!==owner)throw Error("receipt already bound");
   insert.run(hash,owner,"revoked");db.exec("COMMIT");
  }catch(e){db.exec("ROLLBACK");throw e}
 },record(hash,owner,state,device){
  db.exec("BEGIN IMMEDIATE");
  try{
   const row=get.get(hash);
   if(row&&row.owner!==owner)throw Error("receipt already bound");
   if(row?.state==="revoked"&&state==="purchased")throw Error("revoked receipt cannot reactivate");
   insert.run(hash,owner,state);const seq=advance.get(owner,device).seq;db.exec("COMMIT");return seq;
  }catch(e){db.exec("ROLLBACK");throw e}
 }};
}
// Called only on a trusted host with an OAuth token from its credential provider.
export function googleLookup({accessToken,fetchImpl=fetch}){
 return async token=>{
  if(typeof token!=="string"||!token||token.length>4096)throw Error("invalid token");
  const url="https://androidpublisher.googleapis.com/androidpublisher/v3/applications/"+PACKAGE+"/purchases/products/"+PRODUCT+"/tokens/"+encodeURIComponent(token);
  const response=await fetchImpl(url,{headers:{Authorization:"Bearer "+await accessToken()},signal:AbortSignal.timeout(10000),redirect:"error"});
  if(!response.ok)throw Error("Google verification unavailable");
  return response.json();
 };
}
function signed(payload,key){
 const bytes=Buffer.from(JSON.stringify(payload));
 return bytes.toString("base64url")+"."+sign("sha256",bytes,key).toString("base64url");
}
// owner must be derived from authenticated account on trusted host, not request body.
// device is a hash of the registered device public key, not an arbitrary identifier.
export async function reconcile({lookup,registry,privateKey,token,owner,device,now=Date.now()}){
 if(!id(owner)||!id(device)||typeof token!=="string"||!token||token.length>4096)throw Error("invalid identity");
 const purchase=await lookup(token,owner);
 if(purchase?.obfuscatedExternalAccountId!==owner)throw Error("account binding not verified");
 if(purchase.productId!==undefined&&purchase.productId!==PRODUCT)throw Error("product mismatch");
 if(purchase.purchaseToken!==undefined&&purchase.purchaseToken!==token)throw Error("token mismatch");
 if(purchase.purchaseType!==undefined)throw Error("non-production purchase");
 const tokenHash=digest(token);
 if(purchase.purchaseState===1){
  const seq=registry.record(tokenHash,owner,"revoked",device);
  const payload={v:1,iss:"cmf-play",package:PACKAGE,product:PRODUCT,owner,device,tokenHash,seq,status:"revoked",iat:now,exp:now+MAX_AGE,jti:randomUUID()};
  return {status:"revoked",lease:null,revocation:signed(payload,privateKey)};
 }
 if(purchase.purchaseState===2)return {status:"pending",lease:null};
 if(purchase.purchaseState!==0||purchase.consumptionState!==0||purchase.acknowledgementState!==1||purchase.quantity!==1)throw Error("purchase not eligible");
 const seq=registry.record(tokenHash,owner,"purchased",device);
 const payload={v:1,iss:"cmf-play",package:PACKAGE,product:PRODUCT,owner,device,tokenHash,seq,status:"purchased",iat:now,exp:now+MAX_AGE,jti:randomUUID()};
 return {status:"purchased",lease:signed(payload,privateKey)};
}
export function verifyLease(lease,{publicKey,owner,device,now=Date.now()}){
 try{
  if(typeof lease!=="string"||lease.length>8192)return false;
  const parts=lease.split(".");if(parts.length!==2)return false;
  const bytes=Buffer.from(parts[0],"base64url"),signature=Buffer.from(parts[1],"base64url");
  if(!verify("sha256",bytes,publicKey,signature))return false;
  const p=JSON.parse(bytes.toString("utf8"));
  return p.v===1&&p.iss==="cmf-play"&&p.package===PACKAGE&&p.product===PRODUCT&&p.status==="purchased"&&id(owner)&&id(device)&&p.owner===owner&&p.device===device&&id(p.tokenHash)&&Number.isSafeInteger(p.seq)&&p.seq>0&&Number.isSafeInteger(p.iat)&&Number.isSafeInteger(p.exp)&&p.iat<=now&&now<p.exp&&p.exp-p.iat===MAX_AGE;
 }catch{return false}
}
