import {createHash} from "node:crypto";
export function commercialHTML(html){
 const card=/<div class="card pwa-panel" id="premium-card">[\s\S]*?<p id="premium-status" class="form-status" role="status"><\/p><\/div>/;
 if(!card.test(html))throw Error("Premium card missing");
 html=html.replace(card,'<div class="card pwa-panel" id="premium-card"><h2>Condominio Minimo Facile PRO</h2><p id="premium-state" role="status">FREE · fino a 3 appartamenti</p><p>29,99 € una tantum · acquisti non ancora disponibili.</p></div>');
 const match=html.match(/<script>([\s\S]*?)<\/script>/);
 if(!match)throw Error("Inline script missing");
 let script=match[1];
 const start=script.indexOf("function renderPremium()");
 const end=script.indexOf("for(const p of CMFNative.PRO_PAGES)",start);
 if(start<0||end<0)throw Error("Premium script anchors missing");
 script=script.slice(0,start)+'function renderPremium(){document.getElementById("premium-state").textContent="FREE · fino a 3 appartamenti";}\\nfunction refreshPremium(){return CMFNative.refreshLicense().then(()=>{renderPremium();renderUnits()})}\\n'.replaceAll("\\n","\n")+script.slice(end);
 script=script.replace("return demoMode||CMFNative.license().pro","return demoMode||CMFNative.license().pro===true");
 html=html.replace(match[0],()=>"<script>"+script+"</script>");
 const hash=s=>createHash("sha256").update(s).digest("base64");
 html=html.replace("sha256-"+hash(match[1]),"sha256-"+hash(script));
 if(/data-play-event|simulatePlayEvent|premium-buy|premium-reset|storeTestRestore/.test(html))throw Error("Test controls leaked");
 return html;
}
