import test from "node:test";
import assert from "node:assert/strict";
import {generateKeyPairSync} from "node:crypto";
import {acknowledgedLookup,googleAcknowledge} from "./acknowledged-lookup.mjs";
import {createRegistry,reconcile,PRODUCT} from "./play-validator.mjs";
const owner="a".repeat(64),other="b".repeat(64),device="c".repeat(64),token="new-synthetic-ack";
const base={obfuscatedExternalAccountId:owner,productId:PRODUCT,purchaseToken:token,purchaseState:0,consumptionState:0,quantity:1,acknowledgementState:0};

test("new trusted-host ack orchestration: verify owner first, concurrent requests, re-read and uncertain result",async()=>{
 let purchase={...base},calls=0;
 const lookup=acknowledgedLookup({lookup:async()=>({...purchase}),acknowledge:async()=>{calls++;purchase.acknowledgementState=1}});
 await assert.rejects(lookup(token,other),/unverified/);
 assert.equal(calls,0);
 purchase.purchaseState=2;
 assert.equal((await lookup(token,owner)).purchaseState,2);assert.equal(calls,0);
 purchase.purchaseState=0;
 const result=await Promise.all([lookup(token,owner),lookup(token,owner)]);
 assert.equal(result[0].acknowledgementState,1);assert.equal(result[1].acknowledgementState,1);
 assert.equal(calls,1);
 purchase={...base};
 const uncertain=acknowledgedLookup({lookup:async()=>({...purchase}),acknowledge:async()=>{calls++;purchase.acknowledgementState=1;throw Error("timeout after commit")}});
 assert.equal((await uncertain(token,owner)).acknowledgementState,1);
 assert.equal(calls,2);
 purchase={...base};
 const noAck=acknowledgedLookup({lookup:async()=>({...purchase}),acknowledge:async()=>{}});
 await assert.rejects(noAck(token,owner),/not confirmed/);
 const registry=createRegistry(":memory:"),{privateKey}=generateKeyPairSync("rsa",{modulusLength:2048});
 try{
  await assert.rejects(reconcile({lookup:noAck,registry,privateKey,token,owner,device}),/not confirmed/);
  const successful=await reconcile({lookup,registry,privateKey,token,owner,device});
  assert.equal(successful.status,"purchased");assert.ok(successful.lease);
 }finally{registry.close()}
});
test("actual Google write and credential access disabled before network",async()=>{
 const denied=googleAcknowledge({accessToken:async()=>{assert.fail("credential accessed")},fetchImpl:async()=>{assert.fail("network accessed")}});
 await assert.rejects(denied(token),/disabled/);
});
