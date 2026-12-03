import {createHash,createPublicKey,randomBytes,verify} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
import {reconcile} from "./play-validator.mjs";
const hash=x=>createHash("sha256").update(x).digest("hex");
const id=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
export const CHALLENGE_TTL=120000;
export function challengeBytes({nonce,owner,device,tokenHash}){
 return Buffer.from("cmf-play-v1\n"+nonce+"\n"+owner+"\n"+device+"\n"+tokenHash,"utf8");
}
// authenticate is injected by trusted transport; no caller-supplied owner accepted.
export function createProtocol({path,authenticate,lookup,registry,privateKey,clock=Date.now}){
 const db=new DatabaseSync(path);
 db.exec("CREATE TABLE IF NOT EXISTS challenges (nonce TEXT PRIMARY KEY, owner TEXT NOT NULL, device TEXT NOT NULL, token_hash TEXT NOT NULL, expires INTEGER NOT NULL)");
 const add=db.prepare("INSERT INTO challenges VALUES (?,?,?,?,?)");
 const take=db.prepare("DELETE FROM challenges WHERE nonce=? RETURNING *");
 const prune=db.prepare("DELETE FROM challenges WHERE expires<=?");
 const ownerFor=async auth=>{const owner=await authenticate(auth);if(!id(owner))throw Error("unauthorized");return owner};
 const tokenHash=token=>{if(typeof token!=="string"||!token||token.length>4096)throw Error("invalid token");return hash(token)};
 const keyFor=encoded=>{
  if(typeof encoded!=="string"||encoded.length>512)throw Error("invalid key");
  const der=Buffer.from(encoded,"base64url"),key=createPublicKey({key:der,format:"der",type:"spki"});
  if(key.asymmetricKeyType!=="ec"||key.asymmetricKeyDetails.namedCurve!=="prime256v1"||!key.export({format:"der",type:"spki"}).equals(der))throw Error("invalid device key");
  return {key,device:hash(der)};
 };
 return {
  close:()=>db.close(),
  async challenge(auth,{publicKey,token}){
   const owner=await ownerFor(auth),{device}=keyFor(publicKey),now=clock(),nonce=randomBytes(32).toString("base64url"),digest=tokenHash(token);
   prune.run(now);add.run(nonce,owner,device,digest,now+CHALLENGE_TTL);
   return {nonce,owner,device,tokenHash:digest,expires:now+CHALLENGE_TTL};
  },
  async redeem(auth,{nonce,publicKey,token,signature}){
   const owner=await ownerFor(auth),{key,device}=keyFor(publicKey),digest=tokenHash(token);
   if(typeof nonce!=="string"||! /^[A-Za-z0-9_-]{43}$/.test(nonce)||typeof signature!=="string"||signature.length>256)throw Error("invalid proof");
   const row=take.get(nonce);
   if(!row||row.expires<=clock()||row.owner!==owner||row.device!==device||row.token_hash!==digest)throw Error("challenge invalid or used");
   if(!verify("sha256",challengeBytes({nonce,owner,device,tokenHash:digest}),key,Buffer.from(signature,"base64url")))throw Error("invalid proof");
   return reconcile({lookup,registry,privateKey,token,owner,device,now:clock()});
  }
 };
}
