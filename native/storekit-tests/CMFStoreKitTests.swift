import XCTest
import StoreKit
import StoreKitTest

// Hosted simulator XCTest only. No Product.purchase(), AppStore.sync(), production receipts or payment APIs.
final class CMFStoreKitTests: XCTestCase {
    private let productID = "cmf_pro_lifetime"

    @available(iOS 16.0, *)
    private func localEntitlement() async -> Bool {
        for await entry in StoreKit.Transaction.currentEntitlements {
            if case .verified(let transaction) = entry,
               transaction.productID == productID,
               transaction.productType == .nonConsumable,
               transaction.environment == .xcode,
               transaction.revocationDate == nil, !transaction.isUpgraded {
                return true
            }
        }
        return false
    }

    @available(iOS 16.0, *)
    private func waitForEntitlement(_ expected: Bool) async throws {
        for _ in 0..<40 {
            if await localEntitlement() == expected { return }
            try await Task.sleep(nanoseconds: 250_000_000)
        }
        XCTFail("Local StoreKit entitlement did not reach expected state: \(expected)")
        throw NSError(domain: "CMFLocalStoreKitTests", code: 1)
    }

    @MainActor
    func testLocalPurchaseRestoreRefund() async throws {
        #if targetEnvironment(simulator) && DEBUG
        guard #available(iOS 16.0, *) else { throw XCTSkip("Requires iOS 16+") }
        let configuration = try XCTUnwrap(Bundle(for: CMFStoreKitTests.self).url(forResource: "CMF-Pro", withExtension: "storekit"))
        // This API initializes the local Xcode test server from an explicit configuration file.
        let session = try SKTestSession(contentsOf: configuration)
        session.resetToDefaultState()
        session.disableDialogs = true
        session.clearTransactions()
        defer { session.clearTransactions(); session.resetToDefaultState() }
        try await waitForEntitlement(false)
        let products = try await Product.products(for: [productID])
        let product = try XCTUnwrap(products.first(where: { $0.id == productID }))
        XCTAssertEqual(product.type, .nonConsumable)
        // SKTestSession only: no StoreKit production purchase call.
        try session.buyProduct(productIdentifier: productID)
        try await waitForEntitlement(true)
        // Re-query verified currentEntitlements, as the test app's restore path does.
        let restored = await localEntitlement()
        XCTAssertTrue(restored)
        let local = try XCTUnwrap(session.allTransactions().first(where: { $0.productIdentifier == productID }))
        try session.refundTransaction(identifier: local.identifier)
        try await waitForEntitlement(false)
        #else
        XCTFail("StoreKit local tests must run only on a Debug simulator")
        #endif
    }
    @MainActor
    func testCommercialPolicyRejectsLocalTransactions() async throws {
        #if targetEnvironment(simulator) && DEBUG
        guard #available(iOS 16.0, *) else { throw XCTSkip("Requires iOS 16+") }
        let configuration = try XCTUnwrap(Bundle(for: CMFStoreKitTests.self).url(forResource: "CMF-Pro", withExtension: "storekit"))
        let session = try SKTestSession(contentsOf: configuration)
        session.resetToDefaultState()
        session.disableDialogs = true
        session.clearTransactions()
        defer { session.clearTransactions(); session.resetToDefaultState() }
        try session.buyProduct(productIdentifier: productID)
        try await waitForEntitlement(true)
        var local = false
        for await entry in StoreKit.Transaction.currentEntitlements {
            if CMFStoreKitPolicy.local(entry) { local = true }
            XCTAssertFalse(CMFStoreKitPolicy.production(entry), "Xcode transaction must never unlock commercial PRO")
        }
        XCTAssertTrue(local)
        let transaction = try XCTUnwrap(session.allTransactions().first(where: { $0.productIdentifier == productID }))
        try session.refundTransaction(identifier: transaction.identifier)
        try await waitForEntitlement(false)
        for await entry in StoreKit.Transaction.currentEntitlements {
            XCTAssertFalse(CMFStoreKitPolicy.local(entry))
            XCTAssertFalse(CMFStoreKitPolicy.production(entry))
        }
        #else
        XCTFail("Only Debug simulator with local StoreKit configuration")
        #endif
    }

}
