import StoreKit

// Same predicate in commercial plugin and local XCTest. Environment is selected by
// native code, never by JavaScript, an imported archive, or a store response.
enum CMFStoreKitPolicy {
    @available(iOS 16.0, *)
    static func production(_ result: VerificationResult<StoreKit.Transaction>) -> Bool {
        eligible(result, environment: .production)
    }

    #if DEBUG && targetEnvironment(simulator)
    @available(iOS 16.0, *)
    static func local(_ result: VerificationResult<StoreKit.Transaction>) -> Bool {
        eligible(result, environment: .xcode)
    }
    #endif

    @available(iOS 16.0, *)
    private static func eligible(_ result: VerificationResult<StoreKit.Transaction>, environment: AppStore.Environment) -> Bool {
        guard case .verified(let tx) = result else { return false }
        return tx.productID == "cmf_pro_lifetime" && tx.productType == .nonConsumable &&
            tx.environment == environment && tx.revocationDate == nil && !tx.isUpgraded
    }
}
