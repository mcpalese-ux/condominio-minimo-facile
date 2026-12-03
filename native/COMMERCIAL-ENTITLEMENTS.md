# Commercial entitlements (read-only candidate)
- Apple: native StoreKit 2 currentEntitlements, verified production non-consumable only; explicit AppStore.sync restore. StoreKit owns local signed transaction history; no homemade offline receipt cache. Revocations are reflected on refresh when StoreKit receives them; offline devices cannot learn a new remote revocation.
- Android: native BillingClient queryPurchasesAsync and restore query; purchased is verification-required, never PRO. No launchBillingFlow, acknowledge, consume, token export or credentials. A verified backend (Play Developer API, package/product/token checks, replay protection, revocation reconciliation) is required before activation. No service created.
- No new real purchases or store publishing. Test plugins remain excluded. Commercial backup never grants a license.
- Native builds and store sandbox tests are required before release. Apple and Google licenses are platform-specific.
