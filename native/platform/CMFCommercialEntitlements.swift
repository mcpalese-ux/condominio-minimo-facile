import Capacitor
import StoreKit
import Foundation

@objc(CMFCommercialEntitlements)
public class CMFCommercialEntitlements: CAPPlugin, CAPBridgedPlugin {
 public let identifier = "CMFCommercialEntitlements"
 public let jsName = "CMFCommercialEntitlements"
 public let pluginMethods: [CAPPluginMethod] = [
  CAPPluginMethod(name:"status",returnType:CAPPluginReturnPromise),
  CAPPluginMethod(name:"restore",returnType:CAPPluginReturnPromise),
  CAPPluginMethod(name:"purchase",returnType:CAPPluginReturnPromise)]
 private let productID = "cmf_pro_lifetime"
 // Deliberate source-level release gate. No JS, preference, receipt or scheme can enable it.
 private static let realPurchasesEnabled = false
 @MainActor private var operationInProgress = false
 private var updatesTask: Task<Void,Never>?
 public override func load() {
  super.load()
  updatesTask=Task { @MainActor [weak self] in
   guard #available(iOS 16.0, *) else {return}
   for await update in Transaction.updates {
    if Task.isCancelled {return}
    guard let plugin=self else {return}
    guard case .verified(let transaction)=update,
      transaction.productID==plugin.productID,transaction.productType == .nonConsumable,
      transaction.environment == .production else {continue}
    plugin.notifyListeners("licenseChanged",data:[:])
    if Self.realPurchasesEnabled, CMFStoreKitPolicy.production(update) {
     let current=await plugin.inspect()
     if current["pro"] as? Bool == true {await transaction.finish()}
    }
   }
  }
 }
 deinit {updatesTask?.cancel()}
 private func snapshot(_ pro:Bool,_ status:String)->[String:Any]{
  ["product":productID,"platform":"ios","environment":"production","verified":pro,"status":status,"pro":pro]
 }
 private func inspect() async -> [String:Any] {
  guard #available(iOS 16.0, *) else {return snapshot(false,"unavailable")}
  for await item in Transaction.currentEntitlements {
   if CMFStoreKitPolicy.production(item) { return snapshot(true,"purchased") }
  }
  return snapshot(false,"none")
 }
 @objc func status(_ call:CAPPluginCall){Task {call.resolve(await inspect())}}
 @objc func restore(_ call:CAPPluginCall){
  Task { @MainActor in
   guard !operationInProgress else {call.reject("Operazione già in corso.");return}
   operationInProgress=true
   defer {operationInProgress=false}
   guard #available(iOS 16.0, *) else {call.resolve(snapshot(false,"unavailable"));return}
   do {try await AppStore.sync();call.resolve(await inspect())}
   catch {call.reject("Ripristino Apple non riuscito. Nessun dato modificato.")}
  }
 }
 @objc func purchase(_ call:CAPPluginCall){
  // Before any Product.products/purchase call, even on an accidental invocation.
  guard Self.realPurchasesEnabled else {call.reject("Acquisti commerciali disabilitati.");return}
  Task { @MainActor in
   guard !operationInProgress else {call.reject("Operazione già in corso.");return}
   operationInProgress=true
   defer {operationInProgress=false}
   guard #available(iOS 16.0, *) else {call.resolve(snapshot(false,"unavailable"));return}
   do {
    let existing=await inspect()
    if existing["pro"] as? Bool == true {call.resolve(existing);return}
    guard let product=try await Product.products(for:[productID]).first(where:{$0.id==productID && $0.type == .nonConsumable}) else {
     call.resolve(snapshot(false,"unavailable"));return
    }
    switch try await product.purchase() {
    case .success(let result):
     guard CMFStoreKitPolicy.production(result),case .verified(let transaction)=result else {
      call.resolve(snapshot(false,"verification-required"));return
     }
     let delivered=await inspect()
     guard delivered["pro"] as? Bool == true else {call.resolve(snapshot(false,"verification-required"));return}
     call.resolve(delivered)
     await transaction.finish()
    case .pending:call.resolve(snapshot(false,"pending"))
    case .userCancelled:call.resolve(snapshot(false,"cancelled"))
    @unknown default:call.resolve(snapshot(false,"unavailable"))
    }
   } catch {call.reject("Acquisto non riuscito. Nessun dato modificato.")}
  }
 }
}
