"""Audit only inventories from verified Debug build artifacts; no install or build."""
import concurrent.futures
import hashlib
import json
import os
import pathlib
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

ROOT = pathlib.Path("evidence")
OUT = pathlib.Path("native-audit")
OUT.mkdir(exist_ok=True)
SHA = "c39ba5041c924c01662b0e253064be45fecd3ae6"
LOCK = "94761cdd7a1b22e23437f11e89d68b2b8732ab12cbc6b0e2ac7dec57bb9b2add"

def save(name, value):
    (OUT / name).write_text(json.dumps(value, indent=2, sort_keys=True) + "\n")

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

for directory, binary, expected in [
    ("android", "app-debug.apk", "2530e3651c8cfb94eca5f5436448e6d163e229b36fb0732f34b2e59877e6207d"),
    ("ios", "cmf-ios-device-debug-unsigned.zip", "4e954b34a9927adfdb4a4fb1a6d7c431601b0f8d6b9869980f5c6e9009429145"),
]:
    base = ROOT / directory
    assert (base / "source-sha.txt").read_text().strip() == SHA
    assert (base / "npm-lock.sha256").read_text().split()[0] == LOCK
    assert digest(base / binary) == expected

text = (ROOT / "android/android-debug-dependencies.txt").read_text()
assert "debugRuntimeClasspath - Resolved configuration" in text
assert "BUILD SUCCESSFUL" in text
maven = {}
unresolved = []
for line in text.splitlines():
    if "FAILED" in line:
        unresolved.append(line.strip())
    m = re.search(r"(?:\+---|\\---) ([\w.-]+):([\w.-]+)(?::([^\s]+))?(?: -> ([^\s]+))?", line)
    if m:
        group, artifact, version, resolved = m.groups()
        version = resolved or version
        if version and not version.startswith("("):
            maven.setdefault(group + ":" + artifact, set()).add(version)
assert not unresolved, unresolved
assert len(maven) == 68 and all(len(v) == 1 for v in maven.values())
rows = [{"ecosystem": "Maven", "name": n, "version": next(iter(v))}
        for n, v in sorted(maven.items())]
swift = {}
for path in sorted((ROOT / "ios/spm").rglob("Package.resolved")):
    for pin in json.loads(path.read_text())["pins"]:
        loc = pin["location"]
        assert re.fullmatch(r"https://github\.com/[\w.-]+/[\w.-]+(?:\.git)?", loc)
        rev = pin["state"]["revision"]
        assert re.fullmatch(r"[a-f0-9]{40}", rev)
        key = (loc.removesuffix(".git"), rev)
        swift[key] = {"ecosystem": "Git", "name": pin["identity"], "repository": key[0],
                      "version": pin["state"].get("version"), "revision": rev,
                      "scope": "nested dependency lock; build-tool candidate" if pin["identity"] == "swiftlintplugins" else "app SPM lock"}
assert len(swift) == 3
rows += list(swift.values())
save("inventory.json", rows)

def request(url, data=None, headers=None):
    req = urllib.request.Request(url, data=data, headers=headers or {})
    with urllib.request.urlopen(req, timeout=12) as res:
        return res.read()

# Exact resolved Maven versions and Git revisions; absence of matches is not database coverage.
queries = [{"package":{"ecosystem":"Maven","name":r["name"]},"version":r["version"]}
           if r["ecosystem"] == "Maven" else {"commit":r["revision"]} for r in rows]
results = []
for start in range(0, len(queries), 25):
    batch = queries[start:start + 25]
    result = json.loads(request("https://api.osv.dev/v1/querybatch",
                       json.dumps({"queries":batch}).encode(), {"Content-Type":"application/json"}))
    assert len(result["results"]) == len(batch)
    results += result["results"]
matches = [{"dependency":r, "vulnerabilities":result.get("vulns", []),
            "pagination_pending": bool(result.get("next_page_token"))}
           for r, result in zip(rows, results)]
save("osv-native.json", matches)

def licenses(r):
    if r["ecosystem"] == "Maven":
        g, a = r["name"].split(":")
        v = r["version"]
        path = f"{g.replace('.', '/')}/{a}/{v}/{a}-{v}.pom"
        bases = ["https://dl.google.com/dl/android/maven2/", "https://repo.maven.apache.org/maven2/"]
        errors = []
        for base in bases:
            try:
                root = ET.fromstring(request(base + path))
                values = [{"name": el.findtext("{*}name"), "url": el.findtext("{*}url")}
                          for el in root.findall("{*}licenses/{*}license")]
                return {**r, "source": base + path, "licenses": values,
                        "status": "declared" if values else "no explicit POM license; check parent or terms"}
            except (urllib.error.URLError, TimeoutError, ET.ParseError) as e:
                errors.append(str(e)[:150])
        return {**r, "status": "unresolved", "errors": errors}
    url = r["repository"].replace("https://github.com/", "https://api.github.com/repos/") + "/license?ref=" + r["revision"]
    try:
        # GitHub API token only sent to GitHub API, not external package servers.
        value = json.loads(request(url, headers={"Authorization":"Bearer " + os.environ["GH_TOKEN"],
                                                  "Accept":"application/vnd.github+json"}))
        spdx = value.get("license", {}).get("spdx_id")
        return {**r, "source":value.get("html_url"),"licenses":[{"name":spdx}],
                "status":"declared" if spdx and spdx != "NOASSERTION" else "manual review"}
    except (urllib.error.URLError, TimeoutError, ValueError) as e:
        return {**r, "status":"unresolved","error":str(e)[:150]}

with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
    license_rows = list(pool.map(licenses, rows))
save("native-licenses.json", license_rows)
summary = {
    "source_sha": SHA, "npm_lock_sha256": LOCK, "maven_coordinates":len(maven),
    "swift_revisions":len(swift), "osv_queries":len(queries),
    "matched_dependencies":sum(bool(r["vulnerabilities"]) for r in matches),
    "advisory_records":sum(len(r["vulnerabilities"]) for r in matches),
    "pagination_pending":sum(r["pagination_pending"] for r in matches),
    "licenses_declared":sum(r["status"]=="declared" for r in license_rows),
    "license_manual_review":sum(r["status"]!="declared" for r in license_rows),
    "limitations":"Debug runtime Maven graph and recorded Swift locks only; OSV absence is not guaranteed coverage. No Gradle build-plugin graph, OS SDK, local binary/SBOM completeness, commercial build, inherited POM license resolution or legal approval."
}
save("summary.json", summary)
print(json.dumps(summary, indent=2))
if summary["matched_dependencies"] or summary["pagination_pending"]:
    sys.exit(1)
