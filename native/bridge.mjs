import { Capacitor, registerPlugin } from "@capacitor/core";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { AppLauncher } from "@capacitor/app-launcher";
import { safeFilename, validExternalURL, writeBlobChunks } from "./file-utils.mjs";

const Documents=registerPlugin("CMFDocuments");
const PREFIX="cmf-share-";
let busy=false;
export function ready(){return Capacitor.isNativePlatform()&&globalThis.isSecureContext===true&&!!globalThis.crypto?.subtle&&typeof globalThis.crypto?.randomUUID==="function"}
function requireNative(){if(!ready())throw Error("Ambiente nativo sicuro non disponibile. Non modificare o cancellare l’archivio.")}
export async function cleanup(){if(!Capacitor.isNativePlatform())return;try{const {files}=await Filesystem.readdir({path:"",directory:Directory.Cache});for(const f of files){const m=/^cmf-share-(\d{13})-[a-f0-9-]{36}$/.exec(f.name);if(m&&Date.now()-Number(m[1])>86400000)try{await Filesystem.rmdir({path:f.name,directory:Directory.Cache,recursive:true})}catch{}}}catch{}}
export async function saveBlob(blob,name){return handoffBlob(blob,name,false)}
export async function openBlob(blob,name){return handoffBlob(blob,name,true)}
async function handoffBlob(blob,name,preview){
 requireNative();if(busy)throw Error("È già aperta una condivisione.");
 if(!(blob instanceof Blob)||blob.size<1||blob.size>65*1024*1024)throw Error("File vuoto o troppo grande per la condivisione.");
 busy=true;const folder=PREFIX+Date.now()+"-"+crypto.randomUUID(),path=folder+"/"+safeFilename(name);let handedOff=false;
 try{await Filesystem.mkdir({path:folder,directory:Directory.Cache,recursive:true});
 await writeBlobChunks(blob,async(data,first)=>{const options={path,data,directory:Directory.Cache};if(first)await Filesystem.writeFile(options);else await Filesystem.appendFile(options)});
 const result=await Filesystem.stat({path,directory:Directory.Cache});if(result.size!==blob.size)throw Error("Dimensione della copia temporanea non corretta.");
 const {uri}=await Filesystem.getUri({path,directory:Directory.Cache});if(preview){const result=await Documents.openFile({uri});if(result.opened){handedOff=true;return}throw Error("Nessuna anteprima disponibile. Usa Scarica file per condividere il documento.")}const supported=await Share.canShare();if(!supported.value)throw Error("Condivisione di sistema non disponibile.");
 // The receiving application may read the file after the sheet closes. Keep it in cache for up to 24h.
 handedOff=true;await Share.share({title:"Condividi documento",files:[uri],dialogTitle:"Salva o condividi"});
 }finally{busy=false;if(!handedOff)try{await Filesystem.rmdir({path:folder,directory:Directory.Cache,recursive:true})}catch{}}
}
export async function shareText(text){requireNative();if(busy)throw Error("È già aperta una condivisione.");if(typeof text!=="string"||!text.trim()||text.length>100000)throw Error("Testo non valido.");busy=true;try{await Share.share({text,dialogTitle:"Condividi riepilogo"})}finally{busy=false}}
export async function openExternal(raw){requireNative();if(!validExternalURL(raw))throw Error("Destinazione non consentita.");const result=await AppLauncher.openUrl({url:raw});if(!result.completed)throw Error("Impossibile aprire l'app esterna.")}

import {reportHTML} from "./report-html.mjs";
export async function printReport(paper){requireNative();if(busy)throw Error("È già aperta un’operazione nativa.");busy=true;try{return await Documents.printReport({html:reportHTML(paper)})}finally{busy=false}}

export {license,refreshLicense,purchaseTest,restoreTest,resetTest,storeTestInfo,storeTestRestore,storeTestPurchase,simulatePlayEvent} from "./license-bridge.mjs";
export {canAddUnit,mutationAllowed,docMutationAllowed,PRO_PAGES} from "./license-policy.mjs";

export function isAndroid(){return Capacitor.isNativePlatform()&&Capacitor.getPlatform()==="android"}
