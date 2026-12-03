import Capacitor
import StoreKit
import Foundation

@objc(CMFLicensePlugin)
public class CMFLicensePlugin: CAPPlugin, CAPBridgedPlugin {
 public let identifier = "CMFLicensePlugin"
 public let jsName = "CMFLicense"
 public let pluginMethods: [CAPPluginMethod] = [
  CAPPluginMethod(name:"status",returnType:CAPPluginReturnPromise),
  CAPPluginMethod(name:"purchaseTest",returnType:CAPPluginReturnPromise),
  CAPPluginMethod(name:"restoreTest",returnType:CAPPluginReturnPromise),
  CAPPluginMethod(name:"resetTest",returnType:CAPPluginReturnPromise),
  CAPPluginMethod(name:"storeTestInfo",returnType:CAPPluginReturnPromise),
  CAPPluginMethod(name:"storeTestRestore",returnType:CAPPluginReturnPromise),
  CAPPluginMethod(name:"storeTestPurchase",returnType:CAPPluginReturnPromise)]
 private let productID = "cmf_pro_lifetime"
 private let key = "cmf.test.license.v1"
 private func result(_ pro: Bool, _ mode: String = "simulation") -> [String:Any] { ["product":productID,"pro":pro,"test":debugAllowed,"mode":debugAllowed ? mode : "unavailable"] }
 private var debugAllowed: Bool {
 #if DEBUG
 return true
 #else
 return false
 #endif
 }
 private var localStoreEnabled: Bool { debugAllowed && ProcessInfo.processInfo.arguments.contains("--cmf-storekit-local-test") }
 @objc func status(_ call: CAPPluginCall) { if localStoreEnabled { storeTestRestore(call); return }; call.resolve(result(debugAllowed && UserDefaults.standard.bool(forKey:key))) }
 @objc func purchaseTest(_ call: CAPPluginCall) { guard debugAllowed && !localStoreEnabled else {call.reject("Simulazione disabilitata in questa modalità.");return}; UserDefaults.standard.set(true,forKey:key);call.resolve(result(true)) }
 @objc func restoreTest(_ call: CAPPluginCall) { status(call) }
 @objc func resetTest(_ call: CAPPluginCall) { guard debugAllowed && !localStoreEnabled else {call.reject("Simulazione disabilitata in questa modalità.");return}; UserDefaults.standard.removeObject(forKey:key);call.resolve(result(false)) }
 @objc func storeTestInfo(_ call: CAPPluginCall) {
  guard localStoreEnabled else {call.resolve(["message":"StoreKit 2 predisposto. Abilita la configurazione StoreKit locale in Xcode e il flag di test; nessun acquisto reale."]);return}
  Task { do { let p = try await Product.products(for:[productID]); call.resolve(["message":p.first?.displayPrice ?? "Prodotto locale non trovato"]) } catch {call.reject("StoreKit non disponibile.")} }
 }
 @objc func storeTestRestore(_ call: CAPPluginCall) {
  guard localStoreEnabled else {call.reject("StoreKit locale non attivato.");return}
  guard #available(iOS 16.0, *) else {call.reject("Test StoreKit richiede iOS 16 o successivo.");return}
  Task { var entitled=false
   for await item in Transaction.currentEntitlements {
    if case .verified(let tx)=item, tx.productID==productID, tx.environment == .xcode, tx.revocationDate == nil {entitled=true}
   }
   call.resolve(result(entitled,"store-test"))
  }
 }
 @objc func storeTestPurchase(_ call: CAPPluginCall) {
  // No purchase API call in this candidate: even a misconfigured test scheme cannot charge.
  call.reject("Acquisto StoreKit non attivo. Usa la simulazione; il test locale con StoreKit richiede abilitazione esplicita nella prossima fase.")
 }
}
