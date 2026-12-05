// Trusted-host acknowledgement orchestration, not a payment endpoint.
// The actual Google write is source-disabled until a separate reviewed activation.
// This candidate is exercised only with injected synthetic store functions.
import {PRODUCT,PACKAGE} from "./play-validator.mjs";
const identifier=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
function validate(p,token,owner){
 if(!p||!identifier(owner)||p.obfuscatedExternalAccountId!==owner||
    (p.productId!==undefined&&p.productId!==PRODUCT)||
    (p.purchaseToken!==undefined&&p.purchaseToken!==token)||
    p.purchaseType!==undefined)throw Error("unverified purchase");
 if(![0,1,2].includes(p.purchaseState))throw Error("invalid purchase state");
 if(p.purchaseState===0&&(p.consumptionState!==0||p.quantity!==1||
    ![0,1].includes(p.acknowledgementState)))throw Error("purchase not eligible");
 return p;
}
// Single-flight per receipt on one process. Always re-read authoritative status.
// Server registry/identity, distributed reconciliation and durable token vault
// are still required before activation; no credentials/configuration here.
export function acknowledgedLookup({lookup,acknowledge}){
 const inFlight=new Map();
 return async(token,owner)=>{
  if(typeof token!=="string"||!token||token.length>4096||!identifier(owner))throw Error("invalid scope");
  const existing=inFlight.get(token);
  if(existing){
   if(existing.owner!==owner)throw Error("account binding not verified");
   return existing.promise;
  }
  const promise=(async()=>{
   let purchase=validate(await lookup(token),token,owner);
   if(purchase.purchaseState!==0||purchase.acknowledgementState===1)return purchase;
   try{await acknowledge(token)}catch(failure){
    // A timed-out acknowledgement may already have succeeded remotely.
    purchase=validate(await lookup(token),token,owner);
    if(purchase.purchaseState!==0||purchase.acknowledgementState===1)return purchase;
    throw failure;
   }
   purchase=validate(await lookup(token),token,owner);
   if(purchase.purchaseState===0&&purchase.acknowledgementState!==1)throw Error("acknowledgement not confirmed");
   return purchase;
  })();
  inFlight.set(token,{owner,promise});
  try{return await promise}finally{inFlight.delete(token)}
 };
}
const GOOGLE_ACKNOWLEDGEMENT_ENABLED=false;
export function googleAcknowledge({accessToken,fetchImpl=fetch}){
 return async token=>{
  if(!GOOGLE_ACKNOWLEDGEMENT_ENABLED)throw Error("Google acknowledgement disabled");
  if(typeof token!=="string"||!token||token.length>4096)throw Error("invalid token");
  const url="https://androidpublisher.googleapis.com/androidpublisher/v3/applications/"+PACKAGE+"/purchases/products/"+PRODUCT+"/tokens/"+encodeURIComponent(token)+":acknowledge";
  const response=await fetchImpl(url,{method:"POST",headers:{Authorization:"Bearer "+await accessToken(),"Content-Type":"application/json"},body:"{}",signal:AbortSignal.timeout(10000),redirect:"error"});
  if(!response.ok)throw Error("Google acknowledgement unavailable");
 };
}
