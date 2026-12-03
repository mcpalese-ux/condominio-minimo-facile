import test from "node:test";
import assert from "node:assert/strict";
import {PRODUCT,licenseState,mutationAllowed} from "../license-policy.mjs";
// Pure test double: no BillingClient, network, real tokens or payment API.
class PlaySimulator {
 constructor(store=new Map()){this.store=store;this.online=true;}
 transition(event){
  if(!this.online)throw Error("offline");
  const previous=this.store.get(PRODUCT)||"none";
  const allowed={none:["pending","purchased","cancelled"],pending:["purchased","cancelled"],purchased:["refunded","revoked"],cancelled:["pending","purchased"],refunded:["pending","purchased"],revoked:["pending","purchased"]};
  if(!allowed[previous]?.includes(event))throw Error("invalid transition");
  this.store.set(PRODUCT,event);
  return this.restore();
 }
 restore(){const status=this.store.get(PRODUCT)||"none";return licenseState({product:PRODUCT,mode:"simulation",test:true,status,pro:status==="purchased"});}
}
test("Play simulation: pending, cancellation, purchase, offline restart, refund and repurchase",()=>{
 const store=new Map(),play=new PlaySimulator(store);
 assert.equal(play.restore().pro,false);
 assert.equal(play.transition("pending").pro,false);
 assert.equal(play.transition("cancelled").pro,false);
 assert.equal(play.transition("purchased").pro,true);
 const restarted=new PlaySimulator(store);restarted.online=false;
 assert.equal(restarted.restore().pro,true);
 assert.throws(()=>restarted.transition("refunded"),/offline/);
 restarted.online=true;
 assert.equal(restarted.transition("refunded").pro,false);
 assert.equal(restarted.transition("purchased").pro,true);
 assert.equal(restarted.transition("revoked").pro,false);
 assert.equal(new PlaySimulator(store).restore().pro,false);
});
test("downgrade leaves existing archive unchanged",()=>{
 const play=new PlaySimulator();play.transition("purchased");play.transition("revoked");
 const archive={units:[1,2,3,4].map(id=>({id})),meetings:[{id:1}],expenses:[]};
 const before=JSON.stringify(archive);
 assert.equal(mutationAllowed(archive,{...archive,meetings:[]},play.restore().pro),false);
 assert.equal(JSON.stringify(archive),before);
 assert.equal(mutationAllowed(archive,{...archive,expenses:[{id:1}]},false),true);
});
