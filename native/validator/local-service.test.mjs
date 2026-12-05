import test from "node:test";
import assert from "node:assert/strict";
import {generateKeyPairSync,randomBytes,sign} from "node:crypto";
import {mkdtempSync,rmSync,readFileSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {createLocalValidator} from "./local-http.mjs";
import {TEST_AUDIENCE} from "./local-identity-fixture.mjs";
import {ownerFromGoogleSubject} from "./google-identity.mjs";

test("new loopback HTTP identity exchange: signed synthetic identity, one-time nonce, scoped expiring bearer, logout",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"cmf-local-http-")),issuer=generateKeyPairSync("rsa",{modulusLength:2048}),identity=generateKeyPairSync("rsa",{modulusLength:2048});
 let now=1700000000000;
 const subject="cmf-test-subject",token="cmf-test-receipt",fixture={mode:"test-only",audience:TEST_AUDIENCE,identityPublicJwk:identity.publicKey.export({format:"jwk"}),subject,token};
 const options={mode:"test-only",dataDirectory:dir,vaultKey:randomBytes(32),issuerPrivateKey:issuer.privateKey,fixture,clock:()=>now};
 assert.throws(()=>createLocalValidator({...options,mode:"production"}),/production disabled/);
 const service=createLocalValidator(options);
 const enc=x=>Buffer.from(JSON.stringify(x)).toString("base64url");
 const jwt=(nonce,overrides={},signer=identity.privateKey)=>{
  const body=enc({alg:"RS256",kid:"cmf-test-identity"})+"."+enc({iss:"https://accounts.google.com",aud:TEST_AUDIENCE,sub:subject,nonce,iat:Math.floor(now/1000),exp:Math.floor(now/1000)+300,...overrides});
  return body+"."+sign("RSA-SHA256",Buffer.from(body),signer).toString("base64url");
 };
 try{
  await assert.rejects(service.listen(80),/local port/);
  const address=await service.listen(0);assert.equal(address.address,"127.0.0.1");
  const post=async(path,data,bearer)=>{
   const headers={"content-type":"application/json"};if(bearer)headers.authorization="Bearer "+bearer;
   const res=await fetch("http://127.0.0.1:"+address.port+path,{method:"POST",headers,body:JSON.stringify(data)});
   assert.equal(res.headers.get("cache-control"),"no-store");return {status:res.status,data:await res.json()};
  };
  const nonce=async()=>{const r=await post("/identity/nonce",{});assert.equal(r.status,200);return r.data.nonce;};
  let n=await nonce();
  assert.equal((await post("/identity/exchange",{idToken:jwt(n,{},issuer.privateKey),nonce:n})).status,401);
  assert.equal((await post("/identity/exchange",{idToken:jwt(n),nonce:n})).status,401);
  n=await nonce();assert.equal((await post("/identity/exchange",{idToken:jwt(n,{aud:"real-google-client"}),nonce:n})).status,401);
  n=await nonce();assert.equal((await post("/identity/exchange",{idToken:jwt(n,{iss:"https://other.invalid"}),nonce:n})).status,401);
  n=await nonce();assert.equal((await post("/identity/exchange",{idToken:jwt(n,{nonce:"other"}),nonce:n})).status,401);
  n=await nonce();now+=120000;assert.equal((await post("/identity/exchange",{idToken:jwt(n),nonce:n})).status,401);
  n=await nonce();const login=await post("/identity/exchange",{idToken:jwt(n),nonce:n});assert.equal(login.status,200);assert.equal(login.data.owner,ownerFromGoogleSubject(subject));assert.equal(login.data.expires,now+300000);
  const device=generateKeyPairSync("ec",{namedCurve:"prime256v1"}),publicKey=device.publicKey.export({type:"spki",format:"der"}).toString("base64url");
  assert.equal((await post("/challenge",{token,publicKey})).status,401);
  const challenge=await post("/challenge",{token,publicKey},login.data.bearer);assert.equal(challenge.status,200);assert.equal(challenge.data.owner,login.data.owner);
  assert.equal((await post("/identity/logout",{},login.data.bearer)).status,200);
  assert.equal((await post("/challenge",{token,publicKey},login.data.bearer)).status,401);
  n=await nonce();const next=await post("/identity/exchange",{idToken:jwt(n),nonce:n});assert.equal(next.status,200);
  now+=300000;assert.equal((await post("/challenge",{token,publicKey},next.data.bearer)).status,401);
  assert.equal((await post("/admin/reconcile",{})).status,404);
 }finally{await service.close();rmSync(dir,{recursive:true,force:true});}
});
test("new deployment templates are local, disabled and use systemd credentials",()=>{
 const read=p=>readFileSync(new URL("../../ops/cmf-validator-test/"+p,import.meta.url),"utf8");
 const service=read("cmf-validator-test.service"),nginx=read("nginx-local-test.conf");
 assert.match(service,/^ConditionPathExists=\/etc\/cmf-validator-test\/allow-local-test$/m);
 assert.match(service,/^Environment=CMF_MODE=test-only$/m);
 assert.match(service,/^DynamicUser=yes$/m);assert.match(service,/^IPAddressDeny=any$/m);
 assert.equal((service.match(/^LoadCredential=/gm)||[]).length,3);assert.doesNotMatch(service,/^\[Install\]$/m);
 assert.match(nginx,/listen 127\.0\.0\.1:18767;/);assert.match(nginx,/proxy_pass http:\/\/127\.0\.0\.1:18766;/);
 assert.doesNotMatch(nginx,/listen (?:80|443|0\.0\.0\.0|\[::\])/);
 assert.match(read("stage-local-test.sh"),/no credentials, installation, service or network activity/);
});
