import {registerPlugin} from "@capacitor/core";
import {licenseState} from "./license-policy.mjs";
const plugin=registerPlugin("CMFLicense");
let state=licenseState(null);
export function license(){return state}
let generation=0;
export async function refreshLicense(){const token=++generation;try{const next=licenseState(await plugin.status());if(token===generation)state=next}catch{/* retain last in-memory verified test state */}return state}
export async function purchaseTest(){const token=++generation;const next=licenseState(await plugin.purchaseTest());if(token===generation)state=next;return state}
export async function restoreTest(){const token=++generation;const next=licenseState(await plugin.restoreTest());if(token===generation)state=next;return state}
export async function resetTest(){const token=++generation;const next=licenseState(await plugin.resetTest());if(token===generation)state=next;return state}
export async function storeTestInfo(){return plugin.storeTestInfo()}
export async function storeTestRestore(){const token=++generation;const next=licenseState(await plugin.storeTestRestore());if(token===generation)state=next;return state}
export async function storeTestPurchase(){const token=++generation;const next=licenseState(await plugin.storeTestPurchase());if(token===generation)state=next;return state}
