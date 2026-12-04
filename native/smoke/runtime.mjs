import {Capacitor,registerPlugin} from "@capacitor/core";
import {Filesystem,Directory,Encoding} from "@capacitor/filesystem";
const file="cmf-smoke-result.json";
const check=(condition,label)=>{if(!condition)throw Error(label);checks.push(label)};
const checks=[];
async function report(value){await Filesystem.writeFile({path:file,directory:Directory.Cache,encoding:Encoding.UTF8,data:JSON.stringify(value)})}
(async()=>{try{
 check(Capacitor.isNativePlatform(),"native runtime");
 check(globalThis.CMFNative?.ready(),"secure context and WebCrypto");
 check(Capacitor.isPluginAvailable("CMFDocuments"),"native document plugin registered");
 check(Capacitor.isPluginAvailable("CMFLicense"),"native license plugin registered");
 await CMFNative.refreshLicense();
 check(!storageBlocked&&!demoMode,"archive writable and not demo");
 check(!navigator.serviceWorker?.controller,"no PWA service worker in native app");
 const units=[{id:"smoke-a",interior:"1",owner:"Smoke A",phone:"",shares:null},{id:"smoke-b",interior:"2",owner:"Smoke B",phone:"",shares:null}];
 const expense={id:"smoke-e",description:"Pulizia test",category:"Pulizia",date:"2026-03-01",cents:10000,method:"equal",paidDate:null,allocations:allocate(10000,"equal",units)};
 const payment={id:"smoke-p",unitId:"smoke-a",owner:"Smoke A",interior:"1",date:"2026-03-02",cents:2000,method:"Bonifico",note:"",rateId:null,expenseAllocations:[{expenseId:"smoke-e",cents:2000}]};
 const bytes=Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0yQAAAAASUVORK5CYII="),c=>c.charCodeAt(0));
 const ctx=docContext(),existing=await docRead(ctx),first=!appData.condominio;
 if(first){
   check(existing.length===0,"fresh synthetic archive");
   check(!CMFNative.license().pro,"starts FREE");check(!CMFNative.canAddUnit(3,false)&&CMFNative.canAddUnit(2,false),"FREE fourth unit blocked");
   if(Capacitor.getPlatform()==="android"){
     await CMFNative.simulatePlayEvent("pending");check(!CMFNative.license().pro,"Play synthetic pending stays FREE");
     await CMFNative.simulatePlayEvent("cancelled");check(!CMFNative.license().pro,"Play synthetic cancelled stays FREE");
   }
   await CMFNative.purchaseTest();check(CMFNative.license().pro,"simulated purchase unlocks PRO");
   check(CMFNative.canAddUnit(9,true)&&!CMFNative.canAddUnit(10,true),"PRO eleventh unit blocked by shared policy");
   if(Capacitor.getPlatform()==="android"){
     await CMFNative.purchaseTest();check(CMFNative.license().pro,"Play synthetic repeated purchase idempotent");
   }
   const integrity=await registerPlugin("CMFLicense").testLicenseIntegrity();check(integrity.rejected&&integrity.restored,"native secure storage rejects altered entitlement and restores test state");
   saveData({...defaults(),condominio:{name:"CMF native smoke",address:"",year:2026},units,expenses:[expense],payments:[payment]});
   await docWrite(ctx,{kind:"add",docs:[{id:"smoke-file",title:"Foto test",name:"test.png",category:"Altro",expenseId:"smoke-e",type:"image/png",size:bytes.length,createdAt:"2026-03-02T10:00:00.000Z",blob:new Blob([bytes],{type:"image/png"})}]});
 }else {check(appData.condominio.name==="CMF native smoke","synthetic archive after process restart");check(CMFNative.license().pro,"native test license persists after restart");await CMFNative.restoreTest();check(CMFNative.license().pro,"restore simulated license");}
 check(appData.units.length===2&&appData.units.every(u=>u.shares===null),"unknown shares preserved");
 const model=accountingFor(appData,2026);check(model.spent===10000&&model.received===2000&&model.rows[0].balance===3000,"accounting and residual");
 const rows=await docRead(ctx);check(rows.length===1&&rows[0].id==="smoke-file","IndexedDB attachment");
 check(new Uint8Array(await rows[0].blob.arrayBuffer()).every((v,i)=>v===bytes[i])&&rows[0].blob.size===bytes.length,"attachment bytes preserved");
 const password="Only synthetic CI test 2026!",encrypted=await secureEncrypt(await securePack(appData,rows),password);
 check(!encrypted.includes("Smoke A"),"encrypted envelope");
 let rejected=false;try{await secureDecrypt(encrypted,"wrong password")}catch{rejected=true}check(rejected,"wrong password rejected");
 const decoded=await secureUnpack(await secureDecrypt(encrypted,password));
 check(JSON.stringify(decoded.data)===JSON.stringify(appData)&&decoded.docs.length===1,"PWA-compatible encrypted backup round trip");
 check(new Uint8Array(await decoded.docs[0].blob.arrayBuffer()).every((v,i)=>v===bytes[i]),"restored attachment bytes");
 check(!Object.hasOwn(decoded.data,"license")&&!Object.hasOwn(decoded.data,"pro"),"license excluded from backup");if(!first){const before=localStorage.getItem(STORAGE_KEY);if(Capacitor.getPlatform()==="android"){
   await CMFNative.simulatePlayEvent("refunded");check(!CMFNative.license().pro,"Play synthetic refund removes PRO");
   await CMFNative.restoreTest();check(!CMFNative.license().pro,"Play synthetic refund persists on restore");
   await CMFNative.purchaseTest();check(CMFNative.license().pro,"Play synthetic repurchase restores PRO");
   await CMFNative.simulatePlayEvent("revoked");check(!CMFNative.license().pro,"Play synthetic revocation removes PRO");
   await CMFNative.restoreTest();check(!CMFNative.license().pro,"Play synthetic revocation persists on restore");
 }await CMFNative.resetTest();check(!CMFNative.license().pro,"downgrade FREE");check(localStorage.getItem(STORAGE_KEY)===before&&(await docRead(ctx)).length===1,"downgrade preserves accounting and attachment");check(!CMFNative.docMutationAllowed("add",false)&&CMFNative.docMutationAllowed("secureMerge",false),"FREE documents read-only and restore allowed");}
 await report({ok:true,phase:first?"first":"restart",checks,platform:Capacitor.getPlatform()});
}catch(e){try{await report({ok:false,error:String(e),checks,platform:Capacitor.getPlatform()})}catch{}}})();
