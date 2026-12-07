"""Delta-only review of the Android commercial release runtime graph."""
import concurrent.futures
import datetime
import hashlib
import json
import pathlib
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

BASE = pathlib.Path("evidence/baseline/inventory.json")
OUT = pathlib.Path("android-delta-audit")
SOURCE = "b0bdf54a2ee45d0d3d87f882285c8f72f753fa41"
LOCK = "94761cdd7a1b22e23437f11e89d68b2b8732ab12cbc6b0e2ac7dec57bb9b2add"
OUT.mkdir(exist_ok=True)
def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
def save(name, value):
    (OUT / name).write_text(json.dumps(value, indent=2, sort_keys=True) + "\n")
assert digest(BASE) == "4f31e9443d1db3f38a45b2309ae68e3ea5dadd9a87365185eac0c86d2c5da3d8"
assert json.loads(pathlib.Path("evidence/candidate/distribution-manifest.json").read_text())["lockfileSha256"] == LOCK
old = {r["name"]:r["version"] for r in json.loads(BASE.read_text()) if r["ecosystem"] == "Maven"}
assert len(old) == 68
current = json.loads((OUT/"release-inventory.json").read_text())
def valid(s):
    return isinstance(s,str) and bool(re.fullmatch(r"[A-Za-z0-9_.+\-]+",s))
for r in current:
    assert r["ecosystem"] == "Maven" and len(r["name"].split(":")) == 2 and all(valid(x) for x in r["name"].split(":")) and valid(r["version"])
new = {r["name"]:r["version"] for r in current}
assert len(new) == len(current)
expected = {"androidx.credentials:credentials":"1.6.0",
            "androidx.credentials:credentials-play-services-auth":"1.6.0",
            "com.google.android.libraries.identity.googleid:googleid":"1.2.1"}
assert all(new.get(n)==v for n,v in expected.items()), "Expected Credential Manager graph not resolved"
delta = [{**r, "change":"new" if r["name"] not in old else "version-changed",
          "previousVersion":old.get(r["name"])} for r in current if old.get(r["name"]) != r["version"]]
unchanged = [r for r in current if old.get(r["name"])==r["version"]]
removed = [{"ecosystem":"Maven","name":n,"version":v} for n,v in sorted(old.items()) if n not in new]
assert len(delta) + len(unchanged) == len(current)
save("delta.json", {"review":delta,"unchangedExcluded":unchanged,"absentFromRelease":removed})

def request(url, data=None, headers=None):
    req = urllib.request.Request(url, data=data, headers={"User-Agent":"CMF-android-dependency-audit/1.0",**(headers or {})})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req,timeout=20) as res:
                return res.read()
        except urllib.error.HTTPError as e:
            if e.code not in (429,500,502,503,504) or attempt==2:
                raise
            time.sleep(min(20, max(2, int(e.headers.get("Retry-After","0")) if e.headers.get("Retry-After","").isdigit() else 0, 3*(attempt+1))))
        except (urllib.error.URLError,TimeoutError):
            if attempt==2: raise
            time.sleep(3*(attempt+1))

# Do not query already reviewed coordinates.
queries = [{"package":{"ecosystem":"Maven","name":r["name"]},"version":r["version"]} for r in delta]
responses=[]
for start in range(0,len(queries),25):
    batch=queries[start:start+25]
    response=json.loads(request("https://api.osv.dev/v1/querybatch",json.dumps({"queries":batch}).encode(),{"Content-Type":"application/json"}))
    assert len(response["results"])==len(batch)
    responses += response["results"]
matches=[{"dependency":r,"vulnerabilities":response.get("vulns",[]),"paginationPending":bool(response.get("next_page_token"))}
         for r,response in zip(delta,responses)]
save("osv-delta.json",matches)
advisories={}
for item in matches:
    for v in item["vulnerabilities"]:
        if v["id"] not in advisories:
            try: advisories[v["id"]]=json.loads(request("https://api.osv.dev/v1/vulns/"+urllib.parse.quote(v["id"],safe="")))
            except (urllib.error.URLError,TimeoutError,ValueError) as e:
                advisories[v["id"]]={"fetchError":str(e)[:200]}
save("advisories.json",advisories)

GOOGLE="https://dl.google.com/dl/android/maven2/"
CENTRAL="https://repo.maven.apache.org/maven2/"
CENTRAL_ALT="https://repo1.maven.org/maven2/"
def pom(g,a,v):
    assert all(valid(x) for x in (g,a,v))
    path=f"{g.replace('.','/')}/{a}/{v}/{a}-{v}.pom"
    bases=[GOOGLE,CENTRAL,CENTRAL_ALT] if g.startswith(("androidx.","com.google.android.","com.google.firebase","com.android.")) else [CENTRAL,CENTRAL_ALT,GOOGLE]
    errors=[]
    for base in bases:
        try: return ET.fromstring(request(base+path)),base+path
        except (urllib.error.URLError,TimeoutError,ET.ParseError) as e: errors.append(str(e)[:160])
    raise ValueError("; ".join(errors))
def license_chain(g,a,v,seen=None):
    seen=set() if seen is None else seen
    if (g,a,v) in seen or len(seen)>=8: raise ValueError("parent cycle/depth")
    seen.add((g,a,v))
    root,url=pom(g,a,v)
    values=[{"name":el.findtext("{*}name"),"url":el.findtext("{*}url"),"distribution":el.findtext("{*}distribution")}
            for el in root.findall("{*}licenses/{*}license")]
    values=[x for x in values if x["name"] or x["url"]]
    if values: return values,[url]
    parent=root.find("{*}parent")
    if parent is None: return [],[url]
    coords=[parent.findtext("{*}"+x) for x in ("groupId","artifactId","version")]
    if not all(valid(x) for x in coords): return [],[url]
    values,chain=license_chain(*coords,seen)
    return values,[url]+chain
def licenses(r):
    try:
        g,a=r["name"].split(":")
        values,chain=license_chain(g,a,r["version"])
        return {**r,"licenses":values,"pomChain":chain,
                "status":"declared" if values else "manual-review",
                "inherited":bool(values and len(chain)>1)}
    except (ValueError,urllib.error.URLError,TimeoutError) as e:
        return {**r,"licenses":[],"status":"unresolved","error":str(e)[:500]}
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
    license_rows=list(pool.map(licenses,delta))
save("licenses-delta.json",license_rows)
summary={
    "reviewedAtUTC":datetime.datetime.now(datetime.timezone.utc).isoformat(),
    "source":SOURCE,"npmLockSha256":LOCK,
    "baseline":{"run":47366399456,"artifact":15857375722,"mavenCoordinates":len(old),"scope":"previous Debug runtime"},
    "currentScope":"Maven coordinates embedded by AGP in the verified commercial AAB",
    "currentCoordinates":len(current),"new":sum(r["change"]=="new" for r in delta),
    "changed":sum(r["change"]=="version-changed" for r in delta),
    "unchangedExcluded":len(unchanged),"absentFromRelease":len(removed),
    "osvQueries":len(queries),"matchedDependencies":sum(bool(r["vulnerabilities"]) for r in matches),
    "advisoryRecords":sum(len(r["vulnerabilities"]) for r in matches),
    "paginationPending":sum(r["paginationPending"] for r in matches),
    "licensesDeclared":sum(r["status"]=="declared" for r in license_rows),
    "licenseManualReview":sum(r["status"]!="declared" for r in license_rows),
    "limitations":"Delta vs earlier Debug graph; release-specific changes also included. AGP embedded dependency inventory, not bytecode-derived SBOM. No repeat checks on unchanged versions, no build-plugin/SDK audit or legal clearance. OSV absence is not a guarantee. Review actual license terms/NOTICE before publication."
}
save("summary.json",summary)
print(json.dumps(summary,indent=2))
if summary["matchedDependencies"] or summary["paginationPending"] or summary["licenseManualReview"]:
    sys.exit(1)
