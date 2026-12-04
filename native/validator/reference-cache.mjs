// Local reference cache only. Not a substitute for Android Keystore.
// The test harness injects an ephemeral key; never stores key or license in an app backup.
import {createCipheriv,createDecipheriv,randomBytes} from "node:crypto";
import {existsSync,readFileSync,writeFileSync,renameSync} from "node:fs";
export function openReferenceCache(path,key){
 if(!Buffer.isBuffer(key)||key.length!==32)throw Error("invalid cache key");
 const aad=Buffer.from("cmf-test-reference-cache-v1");
 const cache={};
 if(existsSync(path)){
  const [iv,tag,body,...extra]=readFileSync(path,"utf8").split(".");
  if(!iv||!tag||!body||extra.length)throw Error("invalid sealed cache");
  const d=createDecipheriv("aes-256-gcm",key,Buffer.from(iv,"base64url"));
  d.setAAD(aad);d.setAuthTag(Buffer.from(tag,"base64url"));
  const value=JSON.parse(Buffer.concat([d.update(Buffer.from(body,"base64url")),d.final()]).toString("utf8"));
  if(!value||typeof value!=="object"||Array.isArray(value))throw Error("invalid cache");
  Object.assign(cache,value);
 }
 return {cache,save(){
  const iv=randomBytes(12),c=createCipheriv("aes-256-gcm",key,iv);
  c.setAAD(aad);
  const bytes=Buffer.concat([c.update(JSON.stringify(cache),"utf8"),c.final()]);
  const tmp=path+"."+randomBytes(8).toString("hex");
  writeFileSync(tmp,[iv,c.getAuthTag(),bytes].map(x=>x.toString("base64url")).join("."),{mode:0o600,flag:"wx"});
  renameSync(tmp,path);
 }};
}
