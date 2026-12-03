export {ready,cleanup,saveBlob,openBlob,shareText,openExternal,printReport} from "./document-bridge.mjs";
export {canAddUnit,mutationAllowed,docMutationAllowed,PRO_PAGES} from "./license-policy.mjs";
// No commercial entitlement is accepted until authentic store verification is implemented.
const free=Object.freeze({pro:false,test:false,mode:"unavailable"});
export function license(){return free}
export async function refreshLicense(){return free}
