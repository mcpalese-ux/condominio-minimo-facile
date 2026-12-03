import {PRODUCT} from "./license-policy.mjs";
// The caller must be the native commercial bridge. Never accept backup/localStorage claims.
export function commercialState(raw,platform){
 const status=raw?.status;
 const pro=platform==="ios"&&raw?.platform==="ios"&&raw?.environment==="production"&&raw?.product===PRODUCT&&raw?.verified===true&&raw?.pro===true&&status==="purchased";
 return Object.freeze({pro,test:false,mode:"commercial",status:typeof status==="string"?status:"unavailable"});
}
