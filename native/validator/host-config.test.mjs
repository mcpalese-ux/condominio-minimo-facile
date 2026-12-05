import test from "node:test";
import assert from "node:assert/strict";
import {generateKeyPairSync,randomBytes,sign} from "node:crypto";
import {mkdtempSync,readFileSync,rmSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {createTestValidatorHost} from "./host-config.mjs";
import {createSyntheticPlay} from "./synthetic-play.mjs";
import {challengeBytes} from "./protocol.mjs";

test("host configuration refuses production, missing dependencies and real tokens before store lookup",async()=>{
 assert.throws(()=>createTestValidatorHost({mode:"production"}),/activation disabled/);
 assert.throws(()=>createTestValidatorHost({mode:"test-only"}),/incomplete/);
 const dir=mkdtempSync(join(tmpdir(),"cmf-host-"));
 const owner="a".repeat(64),issuer=generateKeyPairSync("rsa",{modulusLength:2048}),key=randomBytes(32);
 let lookups=0,acks=0;const now=1700000000000;
 const host=createTestValidatorHost({mode:"test-only",dataDirectory:dir,vaultKey:key,issuerPrivateKey:issuer.privateKey,
  clock:()=>now,verifyBearer:async b=>b==="session"?owner:null,lookup:async()=>{lookups++;throw Error("not called")},acknowledge:async()=>{acks++;}});
 const post=(path,data,bearer="session")=>host.handle(new Request("https://example.test"+path,{method:"POST",headers:{"content-type":"application/json",authorization:"Bearer "+bearer},body:JSON.stringify(data)}));
 try{
  assert.equal((await post("/challenge",{token:"real-token",publicKey:"x"})).status,400);
  assert.equal((await post("/challenge",{token:"cmf-test-x",publicKey:"x",owner})).status,400);
  assert.equal((await post("/challenge",{token:"cmf-test-x",publicKey:"x"},"wrong")).status,401);
  assert.equal((await post("/fixture/begin",{})).status,404);
  assert.equal((await post("/redeem",{token:"cmf-test-x",publicKey:"x",nonce:"x",signature:"x".repeat(17000)})).status,400);
  for(let i=0;i<37;i++)await post("/challenge",{token:"cmf-test-x",publicKey:"x"});
  assert.equal((await post("/challenge",{token:"cmf-test-x",publicKey:"x"})).status,429);
  assert.equal(lookups,0);assert.equal(acks,0);
 }finally{await host.close();rmSync(dir,{recursive:true,force:true});}
});

test("persistent encrypted host vault reconciles a revoked receipt without a device and preserves terminal state after reopen",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"cmf-vault-")),owner="a".repeat(64);
 const issuer=generateKeyPairSync("rsa",{modulusLength:2048}),device=generateKeyPairSync("ec",{namedCurve:"prime256v1"});
 const publicKey=device.publicKey.export({format:"der",type:"spki"}).toString("base64url"),key=randomBytes(32);
 const store=createSyntheticPlay(),token=store.begin(owner);
 store.complete(token);
 let stale=null;
 const options={mode:"test-only",dataDirectory:dir,vaultKey:key,issuerPrivateKey:issuer.privateKey,
  verifyBearer:async b=>b==="session"?owner:null,lookup:async t=>stale||store.lookup(t),acknowledge:t=>store.acknowledge(t)};
 let host=createTestValidatorHost(options);
 async function post(path,data){
  const res=await host.handle(new Request("https://example.test"+path,{method:"POST",headers:{"content-type":"application/json",authorization:"Bearer session"},body:JSON.stringify(data)}));
  assert.equal(res.status,200);return res.json();
 }
 async function redeem(){
  const c=await post("/challenge",{publicKey,token});
  return post("/redeem",{publicKey,token,nonce:c.nonce,signature:sign("sha256",challengeBytes(c),device.privateKey).toString("base64url")});
 }
 try{
  // Exercise the new host boundary to populate its vault, not the earlier native tests.
  assert.equal((await redeem()).status,"purchased");
  assert.equal(store.acknowledgements,1);
  assert.equal(readFileSync(join(dir,"receipts.sqlite")).includes(Buffer.from(token)),false);
  assert.equal(readFileSync(join(dir,"claims.sqlite")).includes(Buffer.from(token)),false);
  await host.close();
  host=createTestValidatorHost(options);
  stale=await store.lookup(token);
  store.revoke(token);const purchased=stale;stale=null;
  const batch=await host.reconcileBatch({limit:1});
  assert.equal(batch.checked,1);assert.equal(batch.revoked,1);assert.equal(batch.failed,0);assert.match(batch.next,/^[a-f0-9]{64}$/);
  assert.equal(JSON.stringify(batch).includes(token),false);
  assert.equal((await host.reconcileBatch({after:batch.next,limit:1})).checked,0);
  assert.equal(store.acknowledgements,1);
  await host.close();
  host=createTestValidatorHost(options);
  stale=purchased;
  assert.equal((await redeem()).status,"revoked");
  assert.equal(store.acknowledgements,1);
 }finally{await host.close();rmSync(dir,{recursive:true,force:true});}
});
