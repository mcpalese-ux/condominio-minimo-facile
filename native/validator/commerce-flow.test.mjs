import test from "node:test";
import assert from "node:assert/strict";
import {generateKeyPairSync,randomBytes} from "node:crypto";
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createRegistry,MAX_AGE} from "./play-validator.mjs";
import {createProtocol} from "./protocol.mjs";
import {createLocalClient} from "./local-client.mjs";
import {createSyntheticPlay,syntheticAcknowledgedLookup} from "./synthetic-play.mjs";
import {openReferenceCache} from "./reference-cache.mjs";
import {mutationAllowed,canAddUnit} from "../license-policy.mjs";
import {commercialState} from "../commercial-policy.mjs";

test("isolated Play commerce: pending, acknowledgement once, restore, disk restart, refund/revoke, repurchase and archive preservation",async()=>{
 const folder=mkdtempSync(join(tmpdir(),"cmf-commerce-"));
 const issuer=generateKeyPairSync("rsa",{modulusLength:2048}),device=generateKeyPairSync("ec",{namedCurve:"prime256v1"});
 const owner="a".repeat(64),other="b".repeat(64),auth="synthetic-session",key=randomBytes(32);
 const store=createSyntheticPlay(),registry=createRegistry(join(folder,"registry.sqlite"));
 let now=1700000000000;
 const lookup=syntheticAcknowledgedLookup({store,owner});
 const protocol=createProtocol({path:join(folder,"challenges.sqlite"),authenticate:async a=>a===auth?owner:null,
   lookup,registry,privateKey:issuer.privateKey,clock:()=>now});
 const file=join(folder,"license.sealed");
 let disk=openReferenceCache(file,key),token=store.begin(owner);
 const opts={protocol,auth,privateKey:device.privateKey,publicKey:device.publicKey,issuerKey:issuer.publicKey,clock:()=>now};
 const client=()=>createLocalClient({...opts,token,cache:disk.cache});
 const archive={units:[1,2,3,4].map(id=>({id})),expenses:[{id:1}],meetings:[{id:1}]};
 const before=JSON.stringify(archive);
 try{
  assert.equal(await client().refresh(),false);assert.equal(store.acknowledgements,0);
  store.cancel(token);assert.equal(await client().refresh(),false);
  token=store.begin(owner);store.complete(token);
  assert.equal(await client().refresh(),true);assert.equal(store.acknowledgements,1);
  assert.equal(await client().refresh(),true);assert.equal(store.acknowledgements,1);
  assert.equal(canAddUnit(9,true),true);assert.equal(canAddUnit(10,true),false);
  disk.save();assert.ok(!readFileSync(file,"utf8").includes(token));
  disk=openReferenceCache(file,key);
  store.setOnline(false);assert.equal(client().active(),true);
  await assert.rejects(client().refresh(),/offline/);assert.equal(client().active(),true);
  now+=MAX_AGE;assert.equal(client().active(),false);
  store.setOnline(true);assert.equal(await client().refresh(),true);assert.equal(store.acknowledgements,1);
  store.revoke(token);assert.equal(await client().refresh(),false);disk.save();
  disk=openReferenceCache(file,key);assert.equal(client().active(),false);
  assert.equal(mutationAllowed(archive,{...archive,meetings:[]},false),false);
  assert.equal(JSON.stringify(archive),before);
  assert.equal(mutationAllowed(archive,{...archive,expenses:[{id:1},{id:2}]},false),true);
  token=store.begin(owner);store.complete(token);
  assert.equal(await client().refresh(),true);assert.equal(store.acknowledgements,2);
  assert.equal(commercialState({product:"cmf_pro_lifetime",platform:"android",environment:"production",verified:true,pro:true,status:"purchased"},"android").pro,false);
  disk.save();writeFileSync(file,readFileSync(file,"utf8").split(".").map((x,i)=>i===1?"AAAA":x).join("."));
  assert.throws(()=>openReferenceCache(file,key));
  const wrong=store.begin(other);store.complete(wrong);
  await assert.rejects(lookup(wrong),/unverified/);
  await assert.rejects(lookup("real-token"),/synthetic/);
  assert.equal(store.acknowledgements,2);
 }finally{protocol.close();registry.close();rmSync(folder,{recursive:true,force:true})}
});
