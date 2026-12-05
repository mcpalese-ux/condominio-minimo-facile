// Trust boundary for Google Identity. The real OAuth2Client must be supplied by an
// approved integration. No Google request, client ID or secret is configured here.
import {createHash,randomBytes,timingSafeEqual} from "node:crypto";
const issuerOK=x=>x==="accounts.google.com"||x==="https://accounts.google.com";
const subjectOK=x=>typeof x==="string"&&x.length>0&&x.length<=255&&/^[\x21-\x7e]+$/.test(x);
export function ownerFromGoogleSubject(sub){
 if(!subjectOK(sub))throw Error("invalid identity subject");
 return createHash("sha256").update("cmf-license-google-v1\n"+sub,"utf8").digest("hex");
}
// verifyIdToken is the API of Google's official OAuth2Client. Its returned payload
// must already have passed signature verification with trusted Google keys.
// Local fixtures implement this same interface with an isolated ephemeral signer.
export function createGoogleIdentityAdapter({client,audience,authorizedPresenters=[],clock=Date.now}){
 if(typeof client?.verifyIdToken!=="function"||typeof audience!=="string"||!audience||!Array.isArray(authorizedPresenters)||authorizedPresenters.some(x=>typeof x!=="string"||!x))throw Error("identity configuration missing");
 const allowed=new Set([audience,...authorizedPresenters]);
 return async(idToken,nonce)=>{
  if(typeof idToken!=="string"||idToken.length>8192||typeof nonce!=="string"||! /^[A-Za-z0-9_-]{43}$/.test(nonce))throw Error("invalid identity input");
  const ticket=await client.verifyIdToken({idToken,audience});
  const p=ticket?.getPayload?.(),now=Math.floor(clock()/1000);
  if(!p||!issuerOK(p.iss)||p.aud!==audience||!subjectOK(p.sub)||
     !Number.isSafeInteger(p.exp)||p.exp<=now||!Number.isSafeInteger(p.iat)||p.iat>now+60||
     p.exp<=p.iat||p.exp-p.iat>7200||p.nonce!==nonce||
     (p.azp!==undefined&&!allowed.has(p.azp)))throw Error("identity verification rejected");
  return {owner:ownerFromGoogleSubject(p.sub),expires:p.exp*1000};
 };
}
// Ephemeral nonce and session exchange, not a persistent account system.
// Tokens are random, hashed in memory, scoped to the verified subject.
// A service restart invalidates sessions; the user must authenticate again.
export function createLicenseSessions({verifyIdentity,clock=Date.now,limit=256}){
 if(typeof verifyIdentity!=="function"||!Number.isSafeInteger(limit)||limit<1||limit>4096)throw Error("invalid session configuration");
 const nonces=new Map(),sessions=new Map();
 const digest=x=>createHash("sha256").update(x).digest("hex");
 const random=()=>randomBytes(32).toString("base64url");
 const prune=(map,now)=>{for(const [k,v] of map)if(v.expires<=now)map.delete(k)};
 return {
  nonce(){
   const now=clock();prune(nonces,now);
   if(nonces.size>=limit)throw Error("nonce capacity");
   const value=random();nonces.set(digest(value),{expires:now+120000});return {nonce:value,expires:now+120000,serverTime:now};
  },
  async exchange(idToken,nonce){
   if(typeof nonce!=="string"||! /^[A-Za-z0-9_-]{43}$/.test(nonce))throw Error("invalid nonce");
   const k=digest(nonce),entry=nonces.get(k);nonces.delete(k);
   if(!entry||entry.expires<=clock())throw Error("expired or used nonce");
   const verified=await verifyIdentity(idToken,nonce),now=clock();
   if(entry.expires<=now||!/^[a-f0-9]{64}$/.test(verified?.owner||"")||!Number.isSafeInteger(verified?.expires)||verified.expires<=now)throw Error("invalid identity");
   prune(sessions,now);if(sessions.size>=limit)throw Error("session capacity");
   const bearer=random(),expires=Math.min(verified.expires,now+900000);
   sessions.set(digest(bearer),{owner:verified.owner,expires});
   return {bearer,owner:verified.owner,expires,serverTime:now};
  },
  verifyBearer(value){
   if(typeof value!=="string"||! /^[A-Za-z0-9_-]{43}$/.test(value))return null;
   const h=digest(value),v=sessions.get(h);
   if(!v||v.expires<=clock()){sessions.delete(h);return null;}
   return v.owner;
  },
  logout(value){if(typeof value==="string"&&value.length===43)sessions.delete(digest(value));},
  close(){nonces.clear();sessions.clear();}
 };
}
