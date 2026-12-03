import {sign,verify} from "node:crypto";
import {challengeBytes} from "./protocol.mjs";
import {verifyLease} from "./play-validator.mjs";
// Local reference client; no native entitlement activation or production endpoint.
export function createLocalClient({protocol,auth,token,privateKey,publicKey,issuerKey,clock=Date.now,cache}){
 const key=publicKey.export({format:"der",type:"spki"}).toString("base64url");
 return {
  async refresh(){
   const c=await protocol.challenge(auth,{publicKey:key,token});
   const signature=sign("sha256",challengeBytes(c),privateKey).toString("base64url");
   const result=await protocol.redeem(auth,{nonce:c.nonce,publicKey:key,token,signature});
   if(result.status==="pending"){cache.active=false;return false}
   const blob=result.lease||result.revocation;
   if(typeof blob!=="string")throw Error("invalid response");
   const [body,sig]=blob.split(".");const bytes=Buffer.from(body,"base64url");
   if(!verify("sha256",bytes,issuerKey,Buffer.from(sig,"base64url")))throw Error("invalid issuer signature");
   const p=JSON.parse(bytes);
   if(p.owner!==c.owner||p.device!==c.device||p.tokenHash!==c.tokenHash||p.status!==result.status||!Number.isSafeInteger(p.seq)||p.seq<=(cache.seq||0))throw Error("stale or wrong authorization");
   if(result.status==="purchased"&&!verifyLease(blob,{publicKey:issuerKey,owner:c.owner,device:c.device,now:clock()}))throw Error("invalid lease");
   Object.assign(cache,{seq:p.seq,active:result.status==="purchased",lease:result.lease,owner:c.owner,device:c.device,expires:p.exp});
   return cache.active;
  },
  active(){return cache.active===true&&verifyLease(cache.lease,{publicKey:issuerKey,owner:cache.owner,device:cache.device,now:clock()})},
  async renewIfDue(){if(!this.active()||cache.expires-clock()<=86400000)return this.refresh();return true}
 };
}
