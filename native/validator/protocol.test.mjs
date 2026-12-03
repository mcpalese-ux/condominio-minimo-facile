import test from "node:test";
import assert from "node:assert/strict";
import {generateKeyPairSync,sign} from "node:crypto";
import {mkdtempSync,rmSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {createRegistry,MAX_AGE,PRODUCT} from "./play-validator.mjs";
import {createProtocol,challengeBytes,CHALLENGE_TTL} from "./protocol.mjs";
import {createLocalClient} from "./local-client.mjs";
const issuer=generateKeyPairSync("rsa",{modulusLength:2048}),device=generateKeyPairSync("ec",{namedCurve:"prime256v1"});
const owner="a".repeat(64),token="synthetic-receipt",auth="synthetic-session";
test("local protocol proof, replay, expiry, persistent sequence, renewal and revocation",async()=>{
 const folder=mkdtempSync(join(tmpdir(),"cmf-protocol-"));const registry=createRegistry(join(folder,"claims.sqlite"));
 let now=1700000000000,state=0;
 const options={path:join(folder,"challenges.sqlite"),authenticate:async a=>a===auth?owner:null,lookup:async()=>({obfuscatedExternalAccountId:owner,productId:PRODUCT,purchaseState:state,consumptionState:0,acknowledgementState:1,quantity:1}),registry,privateKey:issuer.privateKey,clock:()=>now};
 let protocol=createProtocol(options);
 try{
  const publicKey=device.publicKey.export({format:"der",type:"spki"}).toString("base64url");
  const c=await protocol.challenge(auth,{publicKey,token});
  const proof={nonce:c.nonce,publicKey,token,signature:sign("sha256",challengeBytes(c),device.privateKey).toString("base64url")};
  assert.equal((await protocol.redeem(auth,proof)).status,"purchased");
  await assert.rejects(protocol.redeem(auth,proof),/used/);
  const c2=await protocol.challenge(auth,{publicKey,token});now+=CHALLENGE_TTL;
  await assert.rejects(protocol.redeem(auth,{...proof,nonce:c2.nonce}),/invalid/);
  const c3=await protocol.challenge(auth,{publicKey,token});
  await assert.rejects(protocol.redeem(auth,{...proof,nonce:c3.nonce}),/proof/);
  await assert.rejects(protocol.challenge("wrong",{publicKey,token}),/unauthorized/);
  const cache={},clientOpts={auth,token,privateKey:device.privateKey,publicKey:device.publicKey,issuerKey:issuer.publicKey,clock:()=>now,cache};
  let client=createLocalClient({...clientOpts,protocol});
  assert.equal(await client.refresh(),true);const seq=cache.seq;assert.equal(client.active(),true);
  protocol.close();protocol=createProtocol(options);client=createLocalClient({...clientOpts,protocol});
  now+=MAX_AGE-3600000;assert.equal(await client.renewIfDue(),true);assert.ok(cache.seq>seq);
  state=1;assert.equal(await client.refresh(),false);assert.equal(client.active(),false);
  state=0;await assert.rejects(client.refresh(),/revoked/);
 }finally{protocol.close();registry.close();rmSync(folder,{recursive:true,force:true})}
});

test("offline reference client: no network renewal, expiration and signed revocation fail closed",async()=>{
 const registry=createRegistry(":memory:");
 let now=1700000000000,online=true,state=0;
 const protocol=createProtocol({path:":memory:",authenticate:async a=>a===auth?owner:null,
 lookup:async()=>{if(!online)throw Error("offline");return {obfuscatedExternalAccountId:owner,productId:PRODUCT,purchaseState:state,consumptionState:0,acknowledgementState:1,quantity:1}},
 registry,privateKey:issuer.privateKey,clock:()=>now});
 const cache={},opts={auth,token,privateKey:device.privateKey,publicKey:device.publicKey,issuerKey:issuer.publicKey,clock:()=>now,cache,protocol};
 try{
  let client=createLocalClient(opts);
  assert.equal(await client.refresh(),true);
  online=false;
  client=createLocalClient(opts);
  assert.equal(client.active(),true);
  await assert.rejects(client.refresh(),/offline/);
  assert.equal(client.active(),true);
  now+=MAX_AGE;
  assert.equal(client.active(),false);
  online=true;
  assert.equal(await client.refresh(),true);
  state=1;
  assert.equal(await client.refresh(),false);
  assert.equal(createLocalClient(opts).active(),false);
 }finally{protocol.close();registry.close()}
});
