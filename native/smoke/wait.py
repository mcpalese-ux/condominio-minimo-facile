import json,sys,subprocess,time,pathlib
platform,device,phase,out=sys.argv[1:5]
app="it.condominiominimofacile.app"
for attempt in range(120):
    try:
        if platform=="ios":
            root=subprocess.check_output(["xcrun","simctl","get_app_container",device,app,"data"],text=True).strip()
            raw=(pathlib.Path(root)/"Library/Caches/cmf-smoke-result.json").read_text()
        else:
            raw=subprocess.check_output(["adb","shell","run-as",app,"cat","cache/cmf-smoke-result.json"],text=True,stderr=subprocess.DEVNULL)
        result=json.loads(raw)
        if not result.get("ok"): raise RuntimeError(json.dumps(result))
        if result.get("phase")==phase:
            pathlib.Path(out).write_text(json.dumps(result,indent=2))
            print(json.dumps(result))
            sys.exit(0)
    except (OSError,ValueError,subprocess.CalledProcessError): pass
    time.sleep(2)
raise SystemExit("Native runtime did not produce phase: "+phase)
