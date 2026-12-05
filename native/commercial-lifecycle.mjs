// Serial native license operations. Notifications are invalidations, not entitlements.
export function createLicenseLifecycle({plugin,normalize,onChange=()=>{}}){
 let state=normalize(null),tail=Promise.resolve(),refresh=null;
 function run(action){
  const next=tail.then(async()=>{
   try{state=normalize(await plugin[action]());}
   catch(e){if(action==="status")state=normalize(null);else throw e;}
   onChange(state);return state;
  });
  tail=next.catch(()=>{});
  return next;
 }
 function status(){
  if(!refresh){
   const current=run("status");
   refresh=current.finally(()=>{refresh=null;});
  }
  return refresh;
 }
 // A notification during a status read must trigger a new read AFTER it.
 let dirty=false,drain=null;
 function invalidate(){
  dirty=true;
  if(!drain)drain=(async()=>{while(dirty){dirty=false;if(refresh)await refresh;await status();}})().finally(()=>{drain=null;});
  return drain;
 }
 return {license:()=>state,refresh:status,invalidate,restore:()=>run("restore"),purchase:()=>run("purchase")};
}
