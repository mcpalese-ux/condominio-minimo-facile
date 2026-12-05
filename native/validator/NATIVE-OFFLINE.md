# Native Android commercial offline cache
CMFOfflineEntitlement is included in commercial builds only. Its pinned RSA public key is deliberately empty; no receipt or cached entitlement can activate PRO. No transport, account service or real payment is enabled. The JS commercial gate still rejects Android PRO until reviewed activation.
- SHA256withRSA verification of exact signed bytes, package/product/account/device and validity checks.
- Android Keystore EC P-256 identity and challenge signing (internal, no endpoint). The device ID is SHA-256 of DER public key.
- AES-256-GCM sealed preferences, separate from accounting and backups; no plaintext key export.
- Signed revocation payload from validator; accept rejects old/equal issuance timestamps and reactivation of last revoked token. No destructive accounting action.
- Clock check uses elapsedRealtime and wall clock; rejects backward changes beyond 2 minutes and requires online revalidation after reboot. Same-boot process restart supported. Seven-day maximum validity.
- Limitations: sealed preferences alone cannot prevent replay of a previously valid encrypted blob by a privileged attacker; durable server monotonic sequence/revocation state, secure clock/boot policy and authenticated native transport are required. No claim of rooted-device resistance or actual native test success.
- Future activation requires a trusted production key, proof-of-possession registration, authenticated account, TLS transport, signed refresh/revocation, native instrumented tests and store credentials. Do not activate without approval.

5 dicembre: aggiunta conservazione cifrata del receipt, soppressione persistente dopo none/pending e rinnovo con validatore di test; anchor, sessione e gate commerciali rimangono disabilitati. Collaudo nuovo da acquisire.
