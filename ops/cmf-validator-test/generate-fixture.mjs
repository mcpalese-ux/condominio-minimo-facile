// Optional offline utility for an authorized future local test. No network or deploy.
// Writes ONLY to a newly created external directory. Never commit generated files.
import {generateKeyPairSync,randomBytes,sign} from "node:crypto";
import {mkdirSync,writeFileSync,realpathSync,lstatSync,readFileSync} from "node:fs";
import {resolve,dirname,join,sep,isAbsolute} from "node:path";
import {fileURLToPath} from "node:url";
import {TEST_AUDIENCE} from "../../native/validator/local-identity-fixture.mjs";
const root=realpathSync(fileURLToPath(new URL("../../",import.meta.url)));
const [command,location,nonce]=process.argv.slice(2);
if(!location||!isAbsolute(location))throw Error("absolute private directory required");
const path=resolve(location);
const parent=realpathSync(dirname(path));
const safe=join(parent,path.split(sep).at(-1));
if(safe===root||safe.startsWith(root+sep)||safe==="/")throw Error("outside repository required");
process.umask(0o077);
if(command==="init"){
 mkdirSync(safe,{mode:0o700});
 const creds=join(safe,"credentials"),client=join(safe,"client");
 mkdirSync(creds,{mode:0o700});mkdirSync(client,{mode:0o700});
 const issuer=generateKeyPairSync("rsa",{modulusLength:2048}),identity=generateKeyPairSync("rsa",{modulusLength:2048});
 const subject="cmf-test-"+randomBytes(16).toString("hex"),token="cmf-test-"+randomBytes(16).toString("hex");
 const write=(dir,name,data)=>writeFileSync(join(dir,name),data,{mode:0o600,flag:"wx"});
 write(creds,"vault.key",randomBytes(32));
 write(creds,"issuer.pem",issuer.privateKey.export({format:"pem",type:"pkcs8"}));
 write(creds,"fixture.json",JSON.stringify({mode:"test-only",audience:TEST_AUDIENCE,identityPublicJwk:identity.publicKey.export({format:"jwk"}),subject,token}));
 write(client,"test-signer.pem",identity.privateKey.export({format:"pem",type:"pkcs8"}));
 write(client,"identity.json",JSON.stringify({subject,token}));
 console.log("Created isolated synthetic test credentials. Keep client signer separate; never commit.");
}else if(command==="token"){
 const stat=lstatSync(safe);
 if(!stat.isDirectory()||stat.isSymbolicLink()||(stat.mode&0o077)!==0||! /^[A-Za-z0-9_-]{43}$/.test(nonce||""))throw Error("private fixture directory and nonce required");
 const info=JSON.parse(readFileSync(join(safe,"client","identity.json"),"utf8"));
 if(!info.subject.startsWith("cmf-test-"))throw Error("not synthetic");
 const now=Math.floor(Date.now()/1000),enc=x=>Buffer.from(JSON.stringify(x)).toString("base64url");
 const body=enc({alg:"RS256",kid:"cmf-test-identity"})+"."+enc({iss:"https://accounts.google.com",aud:TEST_AUDIENCE,sub:info.subject,nonce,iat:now,exp:now+300});
 // stdout is an explicit output for a local test client; never log/commit the token.
 process.stdout.write(body+"."+sign("RSA-SHA256",Buffer.from(body),readFileSync(join(safe,"client","test-signer.pem"))).toString("base64url")+"\n");
}else throw Error("init or token required");
