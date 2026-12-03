import {registerPlugin} from "@capacitor/core";
import {licenseState} from "./license-policy.mjs";
const plugin=registerPlugin("CMFLicense");
let state=licenseState(null);
export function license(){return state}
export async function refreshLicense(){try{state=licenseState(await plugin.status())}catch{/* retain last in-memory verified test state */}return state}
export async function purchaseTest(){state=licenseState(await plugin.purchaseTest());return state}
export async function restoreTest(){state=licenseState(await plugin.restoreTest());return state}
export async function resetTest(){state=licenseState(await plugin.resetTest());return state}
export async function storeTestInfo(){return plugin.storeTestInfo()}
export async function storeTestRestore(){state=licenseState(await plugin.storeTestRestore());return state}
export async function storeTestPurchase(){state=licenseState(await plugin.storeTestPurchase());return state}
