import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {createHash} from "node:crypto";
import {adaptNative} from "../adapt-native.mjs";
import {commercialHTML} from "../commercial-edition.mjs";
import {licenseState,mutationAllowed} from "../license-policy.mjs";
test("commercial HTML excludes test controls and retains executable script and CSP",()=>{
 const source=fs.readFileSync(new URL("../../index.html",import.meta.url),"utf8");
 const debug=adaptNative(source),commercial=commercialHTML(debug);
 assert.match(debug,/data-play-event/);
 assert.doesNotMatch(commercial,/data-play-event|simulatePlayEvent|premium-buy|premium-reset|storeTestRestore/);
 const script=commercial.match(/<script>([\s\S]*?)<\/script>/)[1];
 new Function(script);
 assert.ok(commercial.includes("sha256-"+createHash("sha256").update(script).digest("base64")));
});
test("downgrade retains archive and forbids advanced mutation",()=>{
 const archive={units:[{id:1},{id:2},{id:3},{id:4}],meetings:[{id:1}],expenses:[]};
 const saved=JSON.stringify(archive);
 assert.equal(licenseState({pro:true,product:"cmf_pro_lifetime",test:true,mode:"simulation",status:"revoked"}).pro,false);
 assert.equal(mutationAllowed(archive,{...archive,meetings:[]},false),false);
 assert.equal(JSON.stringify(archive),saved);
});
