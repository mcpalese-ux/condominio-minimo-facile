import test from "node:test";
import assert from "node:assert/strict";
import {createLicenseLifecycle} from "../commercial-lifecycle.mjs";
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}};
test("notification during read triggers subsequent authoritative read; repeated refresh coalesces",async()=>{
 const first=deferred(),states=[],reads=[];
 const plugin={status(){reads.push(1);return reads.length===1?first.promise:Promise.resolve({pro:false,status:"revoked"})}};
 const lc=createLicenseLifecycle({plugin,normalize:x=>x||{pro:false,status:"unavailable"},onChange:x=>states.push(x.status)});
 const a=lc.refresh(),b=lc.refresh();
 assert.equal(a,b);await tick();assert.equal(reads.length,1);
 const event=lc.invalidate();first.resolve({pro:true,status:"purchased"});
 await event;assert.equal(reads.length,2);assert.equal(lc.license().status,"revoked");assert.deepEqual(states,["purchased","revoked"]);
});
test("restore and asynchronous refresh serialize; failed action does not erase existing entitlement",async()=>{
 const restore=deferred(),calls=[];
 const plugin={restore(){calls.push("restore");return restore.promise},status(){calls.push("status");return Promise.resolve({pro:true,status:"purchased"})},purchase(){calls.push("purchase");return Promise.reject(Error("disabled"))}};
 const lc=createLicenseLifecycle({plugin,normalize:x=>x||{pro:false,status:"unavailable"}});
 const r=lc.restore(),event=lc.invalidate();await tick();assert.deepEqual(calls,["restore"]);
 restore.resolve({pro:false,status:"none"});await r;await event;assert.deepEqual(calls,["restore","status"]);assert.equal(lc.license().pro,true);
 await assert.rejects(lc.purchase(),/disabled/);assert.equal(lc.license().pro,true);
});
