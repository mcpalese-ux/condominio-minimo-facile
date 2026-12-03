"use strict";
const fs=require("node:fs"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const path="index.html",html=fs.readFileSync(path,"utf8"),script=html.match(/<script>([\s\S]*?)<\/script>/)[1],hash=crypto.createHash("sha256").update(script,"utf8").digest("base64"),updated=html.replace(/script-src 'sha256-[A-Za-z0-9+/=]+'/,"script-src 'sha256-"+hash+"'");
if(process.argv.includes("--write"))fs.writeFileSync(path,updated);else{assert.equal(html,updated,"CSP non aggiornata: node tests/check-csp.cjs --write");assert.ok(html.includes("script-src 'sha256-"+hash+"'"));console.log("CSP script hash verified")}
