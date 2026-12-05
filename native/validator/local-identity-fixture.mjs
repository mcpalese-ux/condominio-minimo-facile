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
export function createFixtureStore({token,subject}){
 if(typeof token!=="string"||! /^cmf-test-[A-Za-z0-9_-]{1,128}$/.test(token)||typeof subject!=="string"||!subject.startsWith("cmf-test-"))throw Error("synthetic store configuration required");
 const owner=ownerFromGoogleSubject(subject);
 let acknowledged=0;
 const lookup=async value=>{
  if(value!==token)throw Error("unknown synthetic receipt");
  return {obfuscatedExternalAccountId:owner,productId:PRODUCT,purchaseToken:token,purchaseState:0,consumptionState:0,quantity:1,acknowledgementState:acknowledged};
 };
 return {lookup,acknowledge:async value=>{await lookup(value);acknowledged=1;}};
}
