"""Read the actual AGP dependency metadata in the verified unsigned AAB.
Schema: AndroidX aabReport app_bundle_dependencies_metadata.proto, commit
fb9ac25c245ad936e385419a4629480634520ed4, Apache-2.0.
No Gradle, installation, compilation, protobuf dependency or network needed.
"""
import hashlib
import json
import pathlib
import zipfile

ROOT=pathlib.Path("evidence/candidate")
OUT=pathlib.Path("android-delta-audit")
OUT.mkdir(exist_ok=True)
AAB=ROOT/"cmf-1.0-commercial-UNSIGNED-NOT-FOR-STORE.aab"
SHA="729fbfe188c379b471081a196e2aa71af9aeefd710231b5f6733641663f81ff3"
assert hashlib.sha256(AAB.read_bytes()).hexdigest()==SHA
manifest=json.loads((ROOT/"distribution-manifest.json").read_text())
assert manifest["source"]=="b0bdf54a2ee45d0d3d87f882285c8f72f753fa41"
assert manifest["sha256"]==SHA and manifest["signed"] is False
assert manifest["realAuthenticationEnabled"] is False and manifest["realPurchasesEnabled"] is False
def fields(data):
    i=0
    def varint():
        nonlocal i
        result=0
        for shift in range(0,70,7):
            if i>=len(data): raise ValueError("truncated varint")
            b=data[i];i+=1
            result|=(b&127)<<shift
            if b<128:return result
        raise ValueError("invalid varint")
    while i<len(data):
        tag=varint();number,wire=tag>>3,tag&7
        if not number:raise ValueError("invalid field")
        if wire==0:value=varint()
        elif wire in (1,2,5):
            length=varint() if wire==2 else (8 if wire==1 else 4)
            if i+length>len(data):raise ValueError("truncated field")
            value=data[i:i+length];i+=length
        else:raise ValueError("unsupported wire type")
        yield number,wire,value
with zipfile.ZipFile(AAB) as z:
    assert z.testzip() is None
    data=z.read("BUNDLE-METADATA/com.android.tools.build.libraries/dependencies.pb")
rows={}
for number,wire,value in fields(data):
    if number!=1:continue
    assert wire==2
    maven=[v for n,w,v in fields(value) if n==1 and w==2]
    assert len(maven)==1,"unknown library type"
    coords={}
    for n,w,v in fields(maven[0]):
        if n in (1,2,5):
            assert w==2 and n not in coords
            coords[n]=v.decode("utf-8")
    assert set(coords)=={1,2,5}
    name=coords[1]+":"+coords[2];version=coords[5]
    assert name not in rows or rows[name]==version,"multiple resolved versions"
    rows[name]=version
assert len(rows)==79
inventory=[{"ecosystem":"Maven","name":k,"version":v} for k,v in sorted(rows.items())]
(OUT/"release-inventory.json").write_text(json.dumps(inventory,indent=2)+"\n")
(OUT/"inventory-provenance.json").write_text(json.dumps({"aabSha256":SHA,"source":manifest["source"],"metadataSha256":hashlib.sha256(data).hexdigest(),"coordinates":len(rows),"artifact":16043619705,"scope":"AGP embedded Maven dependency metadata, not a bytecode-derived SBOM"},indent=2)+"\n")
print("Read",len(rows),"Maven coordinates from the already-built AAB")
