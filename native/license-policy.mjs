export const PRODUCT="cmf_pro_lifetime",FREE_LIMIT=3;
export const ADVANCED=["rates","budgets","fundMovements","splitTables","meetings","closures","works","recurring","suppliers","quotes","maintenance","faults","calendarEvents","contracts","technical","compliance","arrearsReminders","arrearsAgreements"];
export const PRO_PAGES=["rates","budget","variance","statistics","funds","tables","exports","closing","works","recurring","suppliers","quotes","maintenance","faults","calendar","contracts","technical","compliance","arrears","meetings","documents"];
export function licenseState(raw){return {pro:raw?.product===PRODUCT&&raw?.pro===true&&raw?.test===true,mode:raw?.mode==="store-test"?"store-test":"simulation",test:true}}
export function canAddUnit(count,pro){return Number.isInteger(count)&&count>=0&&(pro||count<FREE_LIMIT)}
export function mutationAllowed(previous,next,pro){if(pro)return true;const known=new Set(previous.units.map(u=>u.id));if(next.units.some(u=>!known.has(u.id))&&next.units.length>FREE_LIMIT)return false;return ADVANCED.every(k=>JSON.stringify(previous[k]||[])===JSON.stringify(next[k]||[]))}
export function docMutationAllowed(kind,pro){return pro||["secureMerge","merge","import"].includes(kind)}
