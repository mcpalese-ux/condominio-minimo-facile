import test from "node:test";
import assert from "node:assert/strict";
import {commercialState} from "../commercial-policy.mjs";
const valid={product:"cmf_pro_lifetime",platform:"ios",environment:"production",verified:true,pro:true,status:"purchased"};
test("commercial gate accepts only verified Apple production purchase",()=>{
 assert.equal(commercialState(valid,"ios").pro,true);
 for(const change of [{verified:false},{environment:"sandbox"},{environment:"xcode"},{product:"other"},{status:"revoked"},{status:"refunded"},{status:"pending"},{platform:"android"}])assert.equal(commercialState({...valid,...change},"ios").pro,false);
 for(const p of ["android","web",undefined])assert.equal(commercialState(valid,p).pro,false);
 assert.equal(commercialState(null,"ios").pro,false);
});
