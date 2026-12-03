import Capacitor
import StoreKit
import Foundation
import Security

@objc(CMFLicensePlugin)
public class CMFLicensePlugin: CAPPlugin, CAPBridgedPlugin {
 public let identifier = "CMFLicensePlugin"
 public let jsName = "CMFLicense"
 public let pluginMethods: [CAPPluginMethod] = [
  CAPPluginMethod(name:"status",returnType:CAPPluginReturnPromise),
  CAPPluginMethod(name:"testLicenseIntegrity",returnType:CAPPluginReturnPromise),
  CAPPluginMethod(name:"purchaseTest",returnType:CAPPluginReturnPromise),
  CAPPluginMethod(name:"restoreTest",returnType:CAPPluginReturnPromise),
  CAPPluginMethod(name:"resetTest",returnType:CAPPluginReturnPromise),
  CAPPluginMethod(name:"storeTestInfo",returnType:CAPPluginReturnPromise),
  CAPPluginMethod(name:"storeTestRestore",returnType:CAPPluginReturnPromise),
  CAPPluginMethod(name:"storeTestPurchase",returnType:CAPPluginReturnPromise)]
 private let productID = "cmf_pro_lifetime"
 private let key = "cmf.test.license.v2"
 private var keychainQuery: [String:Any] { [kSecClass as String:kSecClassGenericPassword,kSecAttrService as String:"it.condominiominimofacile.test",kSecAttrAccount as String:key] }
 private func hasTestLicense() -> Bool {
  var q=keychainQuery
  q[kSecReturnData as String]=true
  q[kSecMatchLimit as String]=kSecMatchLimitOne
  var item:CFTypeRef?
  return SecItemCopyMatching(q as CFDictionary,&item)==errSecSuccess && (item as? Data)==Data(productID.utf8)
 }
 private func saveTestLicense() -> Bool {
  let value=Data(productID.utf8)
  let updated=SecItemUpdate(keychainQuery as CFDictionary,[kSecValueData as String:value] as CFDictionary)
  if updated==errSecSuccess{return true}
  guard updated==errSecItemNotFound else{return false}
  var q=keychainQuery
  q[kSecValueData as String]=value
  q[kSecAttrAccessible as String]=kSecAttrAccessibleWhenUnlockedThisDeviceOnly
  return SecItemAdd(q as CFDictionary,nil)==errSecSuccess
 }
 private func removeTestLicense() -> Bool {
  let status=SecItemDelete(keychainQuery as CFDictionary)
  return status==errSecSuccess || status==errSecItemNotFound
 }
 private func result(_ pro: Bool, _ mode: String = "simulation") -> [String:Any] { ["product":productID,"pro":pro,"test":debugAllowed,"mode":debugAllowed ? mode : "unavailable"] }
 private var debugAllowed: Bool {
 #if DEBUG
 return true
 #else
 return false
 #endif
 }
 private var localStoreEnabled: Bool { debugAllowed && ProcessInfo.processInfo.arguments.contains("--cmf-storekit-local-test") }
 @objc func status(_ call: CAPPluginCall) { if localStoreEnabled { storeTestRestore(call); return }; call.resolve(result(debugAllowed && hasTestLicense())) }
 @objc func purchaseTest(_ call: CAPPluginCall) { guard debugAllowed && !localStoreEnabled else {call.reject("Simulazione disabilitata in questa modalità.");return}; guard saveTestLicense() else {call.reject("Keychain non disponibile.");return};call.resolve(result(true)) }
 @objc func restoreTest(_ call: CAPPluginCall) { status(call) }
 @objc func resetTest(_ call: CAPPluginCall) { guard debugAllowed && !localStoreEnabled else {call.reject("Simulazione disabilitata in questa modalità.");return}; guard removeTestLicense() else {call.reject("Keychain non disponibile.");return};call.resolve(result(false)) }
 @objc func testLicenseIntegrity(_ call: CAPPluginCall) {
  guard debugAllowed && !localStoreEnabled && hasTestLicense() else {call.reject("Test requires active simulated license.");return}
  let altered=SecItemUpdate(keychainQuery as CFDictionary,[kSecValueData as String:Data("invalid".utf8)] as CFDictionary)
  guard altered==errSecSuccess else {call.reject("Keychain test update failed.");return}
  let rejected = !hasTestLicense()
  let restored = saveTestLicense() && hasTestLicense()
  call.resolve(["rejected":rejected,"restored":restored])
 }
 @objc func storeTestInfo(_ call: CAPPluginCall) {
  guard localStoreEnabled else {call.resolve(["message":"StoreKit 2 predisposto. Abilita la configurazione StoreKit locale in Xcode e il flag di test; nessun acquisto reale."]);return}
  Task { do { let p = try await Product.products(for:[productID]); call.resolve(["message":p.first?.displayPrice ?? "Prodotto locale non trovato"]) } catch {call.reject("StoreKit non disponibile.")} }
 }
 @objc func storeTestRestore(_ call: CAPPluginCall) {
  guard localStoreEnabled else {call.reject("StoreKit locale non attivato.");return}
  guard #available(iOS 16.0, *) else {call.reject("Test StoreKit richiede iOS 16 o successivo.");return}
  Task { var entitled=false
   for await item in Transaction.currentEntitlements {
    if case .verified(let tx)=item, tx.productID==productID, tx.productType == .nonConsumable, tx.environment == .xcode, tx.revocationDate == nil, !tx.isUpgraded {entitled=true}
   }
   call.resolve(result(entitled,"store-test"))
  }
 }
 @objc func storeTestPurchase(_ call: CAPPluginCall) {
  // No purchase API call in this candidate: even a misconfigured test scheme cannot charge.
  call.reject("Acquisto StoreKit non attivo. Usa la simulazione; il test locale con StoreKit richiede abilitazione esplicita nella prossima fase.")
 }
}
