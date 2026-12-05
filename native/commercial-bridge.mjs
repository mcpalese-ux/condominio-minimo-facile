import {Capacitor,registerPlugin} from "@capacitor/core";
import {commercialState} from "./commercial-policy.mjs";
import {createLicenseLifecycle} from "./commercial-lifecycle.mjs";
export {ready,cleanup,saveBlob,openBlob,shareText,openExternal,printReport} from "./document-bridge.mjs";
export {canAddUnit,mutationAllowed,docMutationAllowed,PRO_PAGES} from "./license-policy.mjs";
const plugin=registerPlugin("CMFCommercialEntitlements");
const lifecycle=createLicenseLifecycle({plugin,normalize:raw=>commercialState(raw,Capacitor.isNativePlatform()?Capacitor.getPlatform():"web"),onChange:()=>document.dispatchEvent(new Event("cmf-license-state"))});
export const license=lifecycle.license;
export const refreshLicense=lifecycle.refresh;
export const restorePurchases=lifecycle.restore;
export const purchasePro=lifecycle.purchase;
let started=false;
export async function watchLicense(){
 if(started||!Capacitor.isNativePlatform())return;
 started=true;
 try{await plugin.addListener("licenseChanged",()=>{lifecycle.invalidate().catch(()=>{});});await lifecycle.invalidate();}catch{ /* foreground refresh remains available */ }
 window.addEventListener("online",()=>{if(!document.hidden)lifecycle.invalidate().catch(()=>{});});
 // Only active/pending entitlements are polled; no background scheduler.
 setInterval(()=>{if(!document.hidden&&(license().pro||["purchased","pending","verification-required"].includes(license().status)))lifecycle.refresh().catch(()=>{});},60000);
}
