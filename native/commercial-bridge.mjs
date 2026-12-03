import {Capacitor,registerPlugin} from "@capacitor/core";
import {commercialState} from "./commercial-policy.mjs";
export {ready,cleanup,saveBlob,openBlob,shareText,openExternal,printReport} from "./document-bridge.mjs";
export {canAddUnit,mutationAllowed,docMutationAllowed,PRO_PAGES} from "./license-policy.mjs";
const plugin=registerPlugin("CMFCommercialEntitlements");
let state=commercialState(null),generation=0;
export function license(){return state}
async function read(restore){
 const token=++generation;
 try{
  const raw=await (restore?plugin.restore():plugin.status());
  if(token===generation)state=commercialState(raw,Capacitor.isNativePlatform()?Capacitor.getPlatform():"web");
 }catch(e){if(token===generation)state=commercialState(null);if(restore)throw e;}
 return state;
}
export async function refreshLicense(){return read(false)}
export async function restorePurchases(){return read(true)}
