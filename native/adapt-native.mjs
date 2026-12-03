import {createHash} from "node:crypto";
export function adaptNative(html){
 function replace(a,b){if(!html.includes(a))throw Error("Native adapter anchor missing: "+a.slice(0,100));html=html.replace(a,b)}
 function line(prefix,fn){const rows=html.split("\n"),i=rows.findIndex(x=>x.startsWith(prefix));if(i<0)throw Error("Native adapter line missing: "+prefix);rows[i]=fn(rows[i]);html=rows.join("\n")}
 function call(line,needle,replacement){if(!line.includes(needle))throw Error("Native call missing: "+needle);return line.replace(needle,replacement)}
 replace('<script>\n"use strict";','<script src="./native-bridge.js"></script>\n<script>\n"use strict";\nif(!globalThis.CMFNative?.ready()){document.body.replaceChildren(Object.assign(document.createElement("p"),{textContent:"Ambiente nativo sicuro non disponibile. Non disinstallare l’app o cancellare i dati."}));throw Error("Native secure context unavailable")}CMFNative.cleanup();');
 line("function downloadJSON(",()=> 'async function downloadJSON(raw,name){await CMFNative.saveBlob(new Blob([raw],{type:"application/json"}),name)}');
 line("function downloadDoc(",()=> 'async function downloadDoc(d){try{await CMFNative.saveBlob(d.blob,d.name);unitMessage(docStatus,"Condivisione chiusa. Verifica dove hai salvato il file.")}catch(e){unitMessage(docStatus,e.message||"Condivisione annullata.",true)}}');
 line("function exportDownload(",()=> 'async function exportDownload(bytes,name,type){await CMFNative.saveBlob(new Blob([bytes],{type}),name)}');
 for(const id of ["backup-export","backup-recovery"]){line('document.getElementById("'+id+'").addEventListener',x=>call(x,'("click",()=>{','("click",async()=>{').replaceAll("downloadJSON(","await downloadJSON("))}
 line('document.getElementById("doc-export").addEventListener',x=>call(x,"downloadJSON(","await downloadJSON("));
 line("function runExport(",x=>x.replace("function runExport(","async function runExport(").replaceAll("exportDownload(","await exportDownload(").replace("Download avviato. Verifica che il file sia stato salvato.","Condivisione chiusa. Verifica che il file sia stato salvato."));
 line('document.getElementById("secure-export").addEventListener',x=>call(x,'downloadJSON(encrypted,"condominio-completo-"+localDateKey()+".cmfbackup");','await downloadJSON(encrypted,"condominio-completo-"+localDateKey()+".cmfbackup");assertCurrentArchive(localStorage,expected);if(!confirm("Hai effettivamente salvato il backup in una posizione sicura, fuori dalla cache dell’app?")){unitMessage(status,"Salvataggio non confermato. Il promemoria rimane attivo.");return}'));
 line('document.getElementById("cal-export").addEventListener',x=>call(x,'("click",()=>{','("click",async()=>{').replace(/,url=URL\.createObjectURL\(new Blob\(\[raw\],\{type:"text\/calendar;charset=utf-8"\}\)\),a=document\.createElement\("a"\);a\.href=url;a\.download=([^;]+);document\.body\.append\(a\);a\.click\(\);a\.remove\(\);setTimeout\(\(\)=>URL\.revokeObjectURL\(url\),60000\);/,';await CMFNative.saveBlob(new Blob([raw],{type:"text/calendar;charset=utf-8"}),$1);'));
 if(html.includes('url=URL.createObjectURL(new Blob([raw],{type:"text/calendar'))throw Error("Calendar adapter failed");
 line("shareSend.addEventListener",x=>call(x,'("click",()=>{','("click",async()=>{').replace('window.open(url,"_blank","noopener,noreferrer");','try{await CMFNative.openExternal(url)}catch(e){unitMessage(shareStatus,e.message,true);return}'));
 line("function supplierContact(",x=>x.replace("function supplierContact(","async function supplierContact(").replace('window.open("https://wa.me/"+phone,"_blank","noopener,noreferrer")','try{await CMFNative.openExternal("https://wa.me/"+phone)}catch(e){alert(e.message)}').replace('else window.location.href="tel:+"+phone','else try{await CMFNative.openExternal("tel:+"+phone)}catch(e){alert(e.message)}'));
 replace('<button class="primary" type="button" id="send-whatsapp">Apri WhatsApp</button>','<button class="primary" type="button" id="send-whatsapp">Apri WhatsApp</button><button class="secondary" type="button" id="native-share-text">Condividi con il dispositivo</button>');
 line("function updateShareActions(",x=>call(x,'shareCopy.disabled=!ready;','shareCopy.disabled=!ready;document.getElementById("native-share-text").disabled=!ready||demoMode||conflict;'));
 replace("shareCopy.addEventListener", 'document.getElementById("native-share-text").addEventListener("click",async()=>{if(demoMode||document.getElementById("native-share-text").disabled||shareOwnershipConflict(appData,currentYear(),shareUnit.value)||!verifyCurrentArchive())return;if(!confirm("Condividere questo riepilogo individuale? Verifica il destinatario nel menu di sistema."))return;try{await CMFNative.shareText(shareMessage.value)}catch(e){unitMessage(shareStatus,e.message||"Condivisione annullata.",true)}});\nshareCopy.addEventListener');
 line("function installedMode(",()=> "function installedMode(){return true}");
 line('if("serviceWorker" in navigator&&window.isSecureContext)',()=> 'pwaCheck.hidden=true;pwaUpdate.hidden=true;pwaStatus.textContent="Versione nativa: risorse incluse nel pacchetto. Gli aggiornamenti avvengono tramite lo store."');
 replace('Versione candidata al rilascio · funziona come app web.','Versione nativa candidata al rilascio.');
 replace('<h2>Installa l’app</h2>','<h2>Informazioni sull’app installata</h2>');
 html=html.replace(/(<a href="\.\/(?:assistenza|privacy|condizioni|presentazione)\.html") target="_blank" rel="noopener noreferrer"/g,"$1");
 const script=html.match(/<script>\n([\s\S]*?)<\/script>/);if(!script)throw Error("Inline script missing");
 // Include the leading newline exactly as in the actual script body.
 const exact=html.match(/<script>([\s\S]*?)<\/script>/)[1];new Function(exact);
 const hash=createHash("sha256").update(exact,"utf8").digest("base64");
 html=html.replace(/script-src 'sha256-[A-Za-z0-9+/=]+'/,"script-src 'self' 'sha256-"+hash+"'");
 return html
}
