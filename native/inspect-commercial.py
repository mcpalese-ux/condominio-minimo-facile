import sys, zipfile
from pathlib import Path
markers=(b"CMFLicensePlugin",b"simulatePlayEvent",b"testLicenseIntegrity",b"premium-buy",b"cmf-test-license-hmac-v2",b"cmf.test.license.v2",b"storeTestPurchase",b"CMFStoreKitTests",b"SKTestSession")
def check(name,data):
    for marker in markers:
        if marker in data: raise SystemExit(f"Test code found in {name}: {marker!r}")
p=Path(sys.argv[1])
if p.suffix==".apk":
    with zipfile.ZipFile(p) as z:
        names=z.namelist()
        assert any(n.endswith(".dex") for n in names)
        assert any(n.endswith("/native-bridge.js") for n in names)
        assert not any(n.endswith(".storekit") for n in names)
        for n in names:
            if n.endswith((".dex",".js",".html")): check(n,z.read(n))
else:
    assert p.is_dir() and (p/"App").is_file()
    assert list(p.rglob("native-bridge.js"))
    assert not list(p.rglob("*.storekit"))
    assert not list(p.rglob("*.xctest"))
    for f in p.rglob("*"):
        if f.is_file() and (f.name=="App" or f.suffix in (".js",".html")): check(str(f),f.read_bytes())
print("Commercial artifact isolation verified:",p)
