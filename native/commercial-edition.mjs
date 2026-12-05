import {createHash} from "node:crypto";
export function commercialHTML(html){
 const card=/<div class="card pwa-panel" id="premium-card">[\s\S]*?<p id="premium-status" class="form-status" role="status"><\/p><\/div>/;
 if(!card.test(html))throw Error("Premium card missing");
 html=html.replace(card,'<div class="card pwa-panel" id="premium-card"><h2>Condominio Minimo Facile PRO</h2><p id="premium-state" role="status">FREE · fino a 3 appartamenti</p><p>29,99 € una tantum (prezzo obiettivo) · acquisti non ancora disponibili.</p><button type="button" id="commercial-purchase" disabled aria-disabled="true">Acquista PRO (non disponibile)</button><button type="button" class="secondary" id="commercial-restore">Ripristina acquisti</button><p id="commercial-status" role="status"></p></div>');
 const match=html.match(/<script>([\s\S]*?)<\/script>/);
 if(!match)throw Error("Inline script missing");
 let script=match[1];
 const start=script.indexOf("function renderPremium()");
 const end=script.indexOf("for(const p of CMFNative.PRO_PAGES)",start);
 if(start<0||end<0)throw Error("Premium script anchors missing");
 script=script.slice(0,start)+'function renderPremium(){const state=CMFNative.license();document.getElementById("premium-state").textContent=state.pro?"PRO attivo":"FREE · fino a 3 appartamenti";document.getElementById("commercial-status").textContent=state.status==="verification-required"?"Acquisto Play rilevato: verifica non ancora abilitata.":state.status==="pending"?"Acquisto in attesa.":state.status==="cancelled"?"Acquisto annullato.":state.status==="revoked"?"Licenza revocata.":state.status==="unavailable"?"Verifica store non disponibile.":"";}\\nfunction refreshPremium(){return CMFNative.refreshLicense().then(()=>{renderPremium();if(syncMatureRecurring())renderExpenses();renderUnits()})}\\ndocument.getElementById("commercial-restore").addEventListener("click",async()=>{try{await CMFNative.restorePurchases();renderPremium();if(syncMatureRecurring())renderExpenses();renderUnits()}catch(e){renderPremium();if(syncMatureRecurring())renderExpenses();renderUnits();document.getElementById("commercial-status").textContent="Ripristino non riuscito."}});\\n'.replaceAll("\\n","\n")+script.slice(end);
 script=script.replace("return demoMode||CMFNative.license().pro","return demoMode||CMFNative.license().pro===true");
 script=script.replace('renderPremium();refreshPremium();document.addEventListener("visibilitychange"','renderPremium();refreshPremium();document.addEventListener("cmf-license-state",()=>{renderPremium();renderUnits()});CMFNative.watchLicense();document.addEventListener("visibilitychange"');
 if(!script.includes("CMFNative.watchLicense()"))throw Error("License lifecycle anchor missing");
 html=html.replace(match[0],()=>"<script>"+script+"</script>");
 const hash=s=>createHash("sha256").update(s).digest("base64");
 html=html.replace("sha256-"+hash(match[1]),"sha256-"+hash(script));
 if(/data-play-event|simulatePlayEvent|premium-buy|premium-reset|storeTestRestore/.test(html))throw Error("Test controls leaked");
 return html;
}
