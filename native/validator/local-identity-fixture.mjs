// Only for disposable local tests. Never accepts Google keys or an actual store.
import {createPublicKey,verify} from "node:crypto";
import {ownerFromGoogleSubject} from "./google-identity.mjs";
import {PRODUCT} from "./play-validator.mjs";
export const TEST_AUDIENCE="cmf-local-test-only";
export function createSyntheticIdentityClient(jwk){
 const key=createPublicKey({key:jwk,format:"jwk"});
 if(key.asymmetricKeyType!=="rsa"||key.asymmetricKeyDetails.modulusLength<2048)throw Error("invalid fixture identity key");
 return {async verifyIdToken({idToken,audience}){
  if(audience!==TEST_AUDIENCE||typeof idToken!=="string"||idToken.length>8192)throw Error("fixture identity only");
  const parts=idToken.split(".");
  if(parts.length!==3||parts.some(x=>! /^[A-Za-z0-9_-]+$/.test(x)))throw Error("invalid fixture token");
  const header=JSON.parse(Buffer.from(parts[0],"base64url"));
  if(header.alg!=="RS256"||header.kid!=="cmf-test-identity"||!verify("RSA-SHA256",Buffer.from(parts[0]+"."+parts[1]),key,Buffer.from(parts[2],"base64url")))throw Error("fixture signature rejected");
  const payload=JSON.parse(Buffer.from(parts[1],"base64url"));
  if(payload.aud!==TEST_AUDIENCE||typeof payload.sub!=="string"||!payload.sub.startsWith("cmf-test-"))throw Error("fixture subject rejected");
  return {getPayload:()=>payload};
 }};
}
export function createFixtureStore({token,subject,accounts}){
 const rows=accounts===undefined?[{token,subject}]:accounts;
 if(!Array.isArray(rows)||rows.length<1||rows.length>8)throw Error("synthetic store configuration required");
 const receipts=new Map(),owners=new Set();
 for(const row of rows){
  if(typeof row?.token!=="string"||! /^cmf-test-[A-Za-z0-9_-]{1,128}$/.test(row.token)||typeof row.subject!=="string"||!row.subject.startsWith("cmf-test-"))throw Error("synthetic store configuration required");
  const owner=ownerFromGoogleSubject(row.subject);
  if(receipts.has(row.token)||owners.has(owner))throw Error("duplicate synthetic scope");
  owners.add(owner);receipts.set(row.token,{owner,acknowledged:0});
 }
 const lookup=async value=>{
  const receipt=receipts.get(value);if(!receipt)throw Error("unknown synthetic receipt");
  return {obfuscatedExternalAccountId:receipt.owner,productId:PRODUCT,purchaseToken:value,purchaseState:0,consumptionState:0,quantity:1,acknowledgementState:receipt.acknowledged};
 };
 return {lookup,acknowledge:async value=>{await lookup(value);receipts.get(value).acknowledged=1;}};
}
