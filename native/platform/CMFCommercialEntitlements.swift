import Capacitor
import StoreKit
import Foundation

@objc(CMFCommercialEntitlements)
public class CMFCommercialEntitlements: CAPPlugin, CAPBridgedPlugin {
 public let identifier = "CMFCommercialEntitlements"
 public let jsName = "CMFCommercialEntitlements"
 public let pluginMethods: [CAPPluginMethod] = [
  CAPPluginMethod(name:"status",returnType:CAPPluginReturnPromise),
  CAPPluginMethod(name:"restore",returnType:CAPPluginReturnPromise)]
 private let productID = "cmf_pro_lifetime"
 private func snapshot(_ pro:Bool,_ status:String)->[String:Any]{
  ["product":productID,"platform":"ios","environment":"production","verified":pro,"status":status,"pro":pro]
 }
 private func inspect() async -> [String:Any] {
  guard #available(iOS 16.0, *) else {return snapshot(false,"unavailable")}
  for await item in Transaction.currentEntitlements {
   if case .verified(let tx)=item, tx.productID==productID,
      tx.productType == .nonConsumable, tx.environment == .production,
      tx.revocationDate == nil, !tx.isUpgraded {
    return snapshot(true,"purchased")
   }
  }
  return snapshot(false,"none")
 }
 @objc func status(_ call:CAPPluginCall){Task {call.resolve(await inspect())}}
 @objc func restore(_ call:CAPPluginCall){
  Task {do {try await AppStore.sync();call.resolve(await inspect())}
   catch {call.reject("Ripristino Apple non riuscito. Nessun dato modificato.")}}
 }
}
