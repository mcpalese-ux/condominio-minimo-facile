from pathlib import Path
import os, sys, json, plistlib, xml.etree.ElementTree as ET
from PIL import Image, ImageOps

here=Path(__file__).resolve().parent
root=here.parent
platform=sys.argv[1]
edition=os.environ.get("CMF_EDITION","test")
if edition not in ("test","commercial"): raise RuntimeError("Unknown edition")
commercial=edition=="commercial"
logo=Image.open(root/"icons/icon-512.png").convert("RGBA")
bg=(18,107,98,255)
def square(size,alpha=False):
    im=Image.new("RGBA",(size,size),bg)
    im.alpha_composite(logo.resize((size,size),Image.Resampling.LANCZOS))
    return im if alpha else im.convert("RGB")
def splash(w,h):
    im=Image.new("RGBA",(w,h),bg)
    n=max(1,int(min(w,h)*0.28))
    icon=logo.resize((n,n),Image.Resampling.LANCZOS)
    im.alpha_composite(icon,((w-n)//2,(h-n)//2))
    return im.convert("RGB")

if platform=="ios":
    app=here/"ios/App/App"
    icons=app/"Assets.xcassets/AppIcon.appiconset"
    icons.mkdir(parents=True,exist_ok=True)
    square(1024).save(icons/"AppIcon-1024.png")
    (icons/"Contents.json").write_text(json.dumps({"images":[{"filename":"AppIcon-1024.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"author":"xcode","version":1}},indent=2))
    splashes=app/"Assets.xcassets/Splash.imageset"
    if splashes.exists():
        for f in splashes.glob("*.png"):
            with Image.open(f) as old: w,h=old.size
            splash(w,h).save(f)
    import shutil
    shutil.copyfile(here/"platform/CMFDocumentsPlugin.swift",app/"CMFDocumentsPlugin.swift")
    shutil.copyfile(here/"platform/CMFStoreKitPolicy.swift",app/"CMFStoreKitPolicy.swift")
    if commercial:
        (app/"CMFLicensePlugin.swift").unlink(missing_ok=True)
        docs=app/"CMFDocumentsPlugin.swift"
        docs.write_text(docs.read_text().replace("CMFLicensePlugin()","CMFCommercialEntitlements()"))
        shutil.copyfile(here/"platform/CMFCommercialEntitlements.swift",app/"CMFCommercialEntitlements.swift")
    else:
        (app/"CMFCommercialEntitlements.swift").unlink(missing_ok=True)
        shutil.copyfile(here/"platform/CMFLicensePlugin.swift",app/"CMFLicensePlugin.swift")
    scene=app/"SceneDelegate.swift"
    if scene.exists():
        text=scene.read_text()
        if "CAPBridgeViewController()" in text: scene.write_text(text.replace("CAPBridgeViewController()","CMFViewController()"))
        elif "CMFViewController()" not in text: raise RuntimeError("iOS scene entry missing")
    storyboard=app/"Base.lproj/Main.storyboard"
    if storyboard.exists():
        text=storyboard.read_text()
        import re
        text,n=re.subn(r'customClass="CAPBridgeViewController"(?: customModule="[^"]+")?(?: customModuleProvider="[^"]+")?', 'customClass="CMFViewController" customModule="App" customModuleProvider="target"',text)
        if n==0 and 'customClass="CMFViewController"' not in text: raise RuntimeError("iOS bridge storyboard anchor missing")
        storyboard.write_text(text)
    else:
        scene=app/"SceneDelegate.swift"
        if not scene.exists(): raise RuntimeError("iOS bridge entry missing")
        text=scene.read_text()
        if "CAPBridgeViewController()" in text: scene.write_text(text.replace("CAPBridgeViewController()","CMFViewController()"))
        elif "CMFViewController()" not in text: raise RuntimeError("iOS scene entry missing")
    info=app/"Info.plist"
    with info.open("rb") as f: p=plistlib.load(f)
    p["CFBundleDisplayName"]="Condominio"
    p["UTExportedTypeDeclarations"]=[{"UTTypeIdentifier":"it.condominiominimofacile.backup","UTTypeDescription":"Backup Condominio Minimo Facile","UTTypeConformsTo":["public.json"],"UTTypeTagSpecification":{"public.filename-extension":["cmfbackup"],"public.mime-type":["application/json"]}}]
    with info.open("wb") as f: plistlib.dump(p,f)
    with (app/"PrivacyInfo.xcprivacy").open("wb") as f: plistlib.dump({"NSPrivacyTracking":False,"NSPrivacyTrackingDomains":[],"NSPrivacyCollectedDataTypes":[],"NSPrivacyAccessedAPITypes":[{"NSPrivacyAccessedAPIType":"NSPrivacyAccessedAPICategoryFileTimestamp","NSPrivacyAccessedAPITypeReasons":["C617.1"]}]},f)
elif platform=="android":
    app=here/"android/app/src/main"
    import shutil
    src=app/"java/it/condominiominimofacile/app"
    if not (src/"MainActivity.java").exists(): raise RuntimeError("Android MainActivity missing")
    for f in ["MainActivity.java","CMFDocumentsPlugin.java"]: shutil.copyfile(here/"platform"/f,src/f)
    if commercial:
        (src/"CMFLicensePlugin.java").unlink(missing_ok=True)
        main=src/"MainActivity.java"
        main.write_text(main.read_text().replace("CMFLicensePlugin.class","CMFCommercialEntitlements.class"))
        shutil.copyfile(here/"platform/CMFCommercialEntitlements.java",src/"CMFCommercialEntitlements.java")
        shutil.copyfile(here/"platform/CMFOfflineEntitlement.java",src/"CMFOfflineEntitlement.java")
        for f in ["CMFPlayProtocolClient.java","CMFPlayHttpsTransport.java","CMFLicenseSession.java","CMFGoogleCredentialProvider.java"]: shutil.copyfile(here/"platform"/f,src/f)
    else:
        (src/"CMFCommercialEntitlements.java").unlink(missing_ok=True)
        (src/"CMFOfflineEntitlement.java").unlink(missing_ok=True)
        for f in ["CMFPlayProtocolClient.java","CMFPlayHttpsTransport.java","CMFLicenseSession.java","CMFGoogleCredentialProvider.java"]: (src/f).unlink(missing_ok=True)
        shutil.copyfile(here/"platform/CMFLicensePlugin.java",src/"CMFLicensePlugin.java")
    gradle=here/"android/app/build.gradle"
    text=gradle.read_text()
    if "com.android.billingclient:billing:" not in text:
        if "dependencies {" not in text: raise RuntimeError("Gradle dependency anchor missing")
        gradle.write_text(text.replace("dependencies {","dependencies {\n    implementation 'com.android.billingclient:billing:8.0.0'",1))
    # Credential Manager dependencies are commercial-only and version pinned.
    # Remove them when regenerating the synthetic test edition in the same checkout.
    text=gradle.read_text()
    credential_deps=[
        "androidx.credentials:credentials:1.6.0",
        "androidx.credentials:credentials-play-services-auth:1.6.0",
        "com.google.android.libraries.identity.googleid:googleid:1.2.1"
    ]
    for dep in credential_deps:
        line="    implementation '"+dep+"'\n"
        text=text.replace(line,"")
    if commercial:
        if "dependencies {" not in text: raise RuntimeError("Gradle dependency anchor missing")
        text=text.replace("dependencies {","dependencies {\n"+"".join("    implementation '"+dep+"'\n" for dep in credential_deps),1)
    gradle.write_text(text)
    manifest=app/"AndroidManifest.xml"
    ns="http://schemas.android.com/apk/res/android"
    ET.register_namespace("android",ns)
    tree=ET.parse(manifest);application=tree.getroot().find("application")
    if application is None: raise RuntimeError("Manifest application missing")
    application.set("{"+ns+"}allowBackup","false")
    application.set("{"+ns+"}usesCleartextTraffic","false")
    tree.write(manifest,encoding="utf-8",xml_declaration=True)
    res=app/"res"
    for f in res.glob("mipmap*/ic_launcher*.png"):
        with Image.open(f) as old: w,h=old.size
        if "foreground" in f.stem:
            im=Image.new("RGBA",(w,h),(0,0,0,0));n=int(min(w,h)*0.58);im.alpha_composite(logo.resize((n,n),Image.Resampling.LANCZOS),((w-n)//2,(h-n)//2));im.save(f)
        elif "background" in f.stem: Image.new("RGB",(w,h),bg[:3]).save(f)
        else: square(w).resize((w,h)).save(f)
    for f in res.glob("drawable*/splash.png"):
        with Image.open(f) as old: w,h=old.size
        splash(w,h).save(f)
    for f in res.glob("values*/ic_launcher_background.xml"):
        xml=ET.parse(f)
        for c in xml.getroot().findall("color"): 
            if c.get("name")=="ic_launcher_background": c.text="#126B62"
        xml.write(f,encoding="utf-8",xml_declaration=True)
    for f in res.glob("values*/styles.xml"):
        xml=ET.parse(f);changed=False
        for st in xml.getroot().findall("style"):
            if st.get("name")=="AppTheme.NoActionBarLaunch":
                for key,val in [("windowSplashScreenBackground","#126B62"),("windowSplashScreenAnimatedIcon","@mipmap/ic_launcher")]:
                    item=next((x for x in st.findall("item") if x.get("name")==key),None)
                    if item is None: item=ET.SubElement(st,"item",{"name":key})
                    item.text=val
                changed=True
        if changed: xml.write(f,encoding="utf-8",xml_declaration=True)
else: raise RuntimeError("Unknown platform")
print("Native branding and platform settings prepared:",platform)
