import test from "node:test";
import assert from "node:assert/strict";
import {generateKeyPairSync} from "node:crypto";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createRegistry,reconcile,verifyLease,googleLookup,MAX_AGE,PRODUCT} from "./play-validator.mjs";
const {privateKey,publicKey}=generateKeyPairSync("rsa",{modulusLength:2048});
const owner="a".repeat(64),device="b".repeat(64),now=1700000000000;
const valid={obfuscatedExternalAccountId:owner,productId:PRODUCT,purchaseState:0,consumptionState:0,acknowledgementState:1,quantity:1};
test("purchase, persistent replay prevention, restore, revoke, tamper, expiration",async()=>{
 const folder=mkdtempSync(join(tmpdir(),"cmf-validator-"));const file=join(folder,"claims.sqlite");let registry=createRegistry(file);
 const args={privateKey,owner,device,token:"synthetic-token",now};
 try{
  const {lease}=await reconcile({...args,registry,lookup:async()=>valid});
  const verifyArgs={publicKey,owner,device,now};
  assert.ok(verifyLease(lease,verifyArgs));
  assert.equal(verifyLease(lease,{...verifyArgs,device:"c".repeat(64)}),false);
  assert.equal(verifyLease(lease,{...verifyArgs,now:now+MAX_AGE}),false);
  assert.equal(verifyLease(lease.split(".")[0]+".AAAA",verifyArgs),false);
  registry.close();registry=createRegistry(file);
  assert.equal((await reconcile({...args,registry,lookup:async()=>valid})).status,"purchased");
  const other="d".repeat(64);
  await assert.rejects(reconcile({...args,registry,owner:other,lookup:async()=>({...valid,obfuscatedExternalAccountId:other})}),/already bound/);
  const revoked=await reconcile({...args,registry,lookup:async()=>({...valid,purchaseState:1})});
  assert.equal(revoked.status,"revoked");assert.equal(revoked.lease,null);assert.ok(revoked.revocation);assert.equal(verifyLease(revoked.revocation,verifyArgs),false);
  await assert.rejects(reconcile({...args,registry,lookup:async()=>valid}),/revoked/);
  // An offline lease cannot know of a remote revocation until reconciliation or expiry.
 }finally{registry.close();rmSync(folder,{recursive:true,force:true})}
});
test("reject test, wrong account, wrong product, consumed or unacknowledged purchase; pending never grants",async()=>{
 const registry=createRegistry(":memory:");const args={privateKey,owner,device,token:"synthetic",now,registry};
 try{
  for(const delta of [{purchaseType:0},{obfuscatedExternalAccountId:"x"},{productId:"wrong"},{consumptionState:1},{acknowledgementState:0},{quantity:2}])await assert.rejects(reconcile({...args,lookup:async()=>({...valid,...delta})}));
  assert.deepEqual(await reconcile({...args,lookup:async()=>({...valid,purchaseState:2})}),{status:"pending",lease:null});
 }finally{registry.close()}
});
test("Google adapter makes only fixed read request and rejects HTTP failures",async()=>{
 const lookup=googleLookup({accessToken:async()=>"fake",fetchImpl:async(url,opts)=>{
  assert.match(url,/androidpublisher\.googleapis\.com/);assert.ok(url.endsWith("/a%2Fb"));assert.equal(opts.headers.Authorization,"Bearer fake");return {ok:false};
 }});
 await assert.rejects(lookup("a/b"),/unavailable/);
});

test("signed offline lease has exact owner, device, product, time and cannot be restored by altered payload",async()=>{
 const registry=createRegistry(":memory:");
 try{
  const args={privateKey,owner,device,token:"synthetic-offline",now,registry,lookup:async()=>valid};
  const {lease}=await reconcile(args), verifyArgs={publicKey,owner,device,now};
  assert.equal(verifyLease(lease,{...verifyArgs,now:now-1}),false);
  assert.equal(verifyLease(lease,{...verifyArgs,now:now+MAX_AGE-1}),true);
  assert.equal(verifyLease(lease,{...verifyArgs,now:now+MAX_AGE}),false);
  assert.equal(verifyLease(lease,{...verifyArgs,owner:"c".repeat(64)}),false);
  const [body,sig]=lease.split("."), payload=JSON.parse(Buffer.from(body,"base64url").toString("utf8"));
  for(const delta of [{product:"other"},{status:"revoked"},{exp:now+MAX_AGE*2},{seq:999}]){
   const altered=Buffer.from(JSON.stringify({...payload,...delta})).toString("base64url")+"."+sig;
   assert.equal(verifyLease(altered,verifyArgs),false);
  }
  const next=await reconcile({...args,now:now+1000,device:"d".repeat(64)});
  assert.equal(verifyLease(next.lease,{...verifyArgs,now:now+1000}),false);
  assert.equal(verifyLease(next.lease,{...verifyArgs,device:"d".repeat(64),now:now+1000}),true);
 }finally{registry.close()}
});
