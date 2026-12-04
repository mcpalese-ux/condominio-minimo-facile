// Local synthetic store, never bundled in native www or commercial app.
import {randomUUID} from "node:crypto";
import {PRODUCT} from "./play-validator.mjs";

export function createSyntheticPlay() {
 const receipts=new Map();
 let online=true,acks=0;
 const read=token=>{
  if(!online)throw Error("synthetic store offline");
  const p=receipts.get(token);
  if(!p)throw Error("unknown synthetic receipt");
  return p;
 };
 return {
  setOnline(value){online=value===true},
  get acknowledgements(){return acks},
  begin(owner){
   if(!online)throw Error("synthetic store offline");
   if(typeof owner!=="string"||!/^[a-f0-9]{64}$/.test(owner))throw Error("invalid account");
   const token="cmf-test-"+randomUUID();
   receipts.set(token,{obfuscatedExternalAccountId:owner,productId:PRODUCT,purchaseToken:token,
      purchaseState:2,consumptionState:0,acknowledgementState:0,quantity:1});
   return token;
  },
  complete(token){const p=read(token);if(p.purchaseState!==2)throw Error("not pending");p.purchaseState=0},
  cancel(token){const p=read(token);if(p.purchaseState!==2)throw Error("not pending");p.purchaseState=1},
  revoke(token){const p=read(token);if(p.purchaseState!==0)throw Error("not purchased");p.purchaseState=1},
  async lookup(token){return {...read(token)}},
  async acknowledge(token){
   const p=read(token);
   if(p.purchaseState!==0||p.consumptionState!==0)throw Error("not eligible");
   if(p.acknowledgementState===0){p.acknowledgementState=1;acks++}
  }
 };
}

// Adapter for test only: verifies store response before any acknowledgement,
// then rereads the store. A fake acknowledgement cannot make an invalid receipt valid.
export function syntheticAcknowledgedLookup({store,owner}) {
 return async token=>{
  if(typeof token!=="string"||!token.startsWith("cmf-test-"))throw Error("only synthetic tokens allowed");
  const p=await store.lookup(token);
  if(p.obfuscatedExternalAccountId!==owner||p.productId!==PRODUCT||p.purchaseToken!==token||
     p.quantity!==1||p.consumptionState!==0||p.purchaseType!==undefined)throw Error("unverified purchase");
  if(p.purchaseState===0&&p.acknowledgementState===0)await store.acknowledge(token);
  return store.lookup(token);
 };
}
