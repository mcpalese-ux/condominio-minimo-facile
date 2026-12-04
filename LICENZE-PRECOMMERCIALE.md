# Licenze FREE/PRO – completamento di test e scelta architetturale

Data: 3 dicembre 2026. Base: 40978644841b0caf9bf179f4c5e82f5a72b0806c. Nessun costo autorizzato, acquisto reale, pubblicazione, nuovo modulo gestionale, modifica archivio o backup.

## Apple
Usare StoreKitTest/SKTestSession con configurazione locale esplicita, senza App Store Connect. XCTest Debug simulatore prova acquisto esterno simulato, verifica transazione .xcode non consumabile, rilettura currentEntitlements (equivalente al controllo locale del ripristino) e rimborso. Non chiama Product.purchase() o AppStore.sync(). Non certifica acquisto/restore remoto, pending, reinstallazione o offline fisico. Release non contiene target/test/config. L'app commerciale resta read-only per licenze production verificate e senza acquisti nuovi.

## Android
Il simulatore debug nativo è isolato dalla release, usa HMAC Android Keystore e prova offline, pending, annullamento, acquisto ripetuto idempotente, rimborso, riacquisto, revoca e conservazione dati. Il validatore locale SQLite/RSA/ECDSA è prototipo senza endpoint: prova vincoli account/dispositivo/token, anti-replay, scadenza sette giorni, revoca, alterazione e rete assente. Non prova cache nativa commerciale end-to-end: chiave RSA fidata vuota, trasporto assente, gate JavaScript Android fail-closed. Nessun launchBillingFlow, acknowledge o acquisto reale aggiunto. Play Billing Lab richiede configurazione Console e license tester; non attivare senza autorizzazione.

## Valutazione costi e sicurezza
| Opzione | Costi infrastruttura | Limiti |
|---|---|---|
| Apple StoreKit 2 nativo | Nessun backend gestionale dedicato | Account sviluppatore e condizioni store in futuro; transazioni e revoche verificate da StoreKit; offline fisico da provare |
| Android client-only | Nessun server dedicato | Verifica firma locale e query Play possibili, ma maggiore rischio di manomissione/replay, minore controllo revoche; non equiparare al backend verificato |
| Android validatore separato su infrastruttura già disponibile o free tier | Possibile zero costo incrementale, non garantito | Richiede endpoint TLS, credenziali Google protette, identità licenza, persistenza, acknowledgments idempotenti, riconciliazione/rate limit e monitoraggio; nessun dato contabile o documentale trasmesso |

**Proposta:** mantenere offline l'archivio monoutente, usare StoreKit 2 nativo per Apple; per Android preferire validatore licenze minimo su infrastruttura esistente solo dopo approvazione e verifica costo/gestione. Nessun abbonamento utente; 29,99 EUR una tantum. La licenza Android prototipo dura sette giorni dall'ultima verifica, non è un abbonamento; dopo scadenza o reboot secondo policy corrente, PRO commerciale non sarebbe garantito offline. Prima della vendita valutare compromesso fra uso offline e antifrode e comunicarlo. Una revoca remota non è rilevabile istantaneamente offline. Non introdurre un account condominiale, né cloud dei documenti.

## Gate residui
CI nuovo test Apple e Android/validator; esiti non anticipati. Progettare percorso commerciale testabile senza pagamenti e firma; in futuro sandbox Apple/Play con tester autorizzati, acquisto reale solo dopo autorizzazione separata; verificare restore tra dispositivi stessa piattaforma, pending/revoche, acknowledgment e protezione dopo riavvio. Nessuna attivazione commerciale in questa fase. Nessuna promozione RC.

Fonti: https://developer.apple.com/documentation/storekittest/sktestsession ; https://developer.apple.com/documentation/xcode/setting-up-storekit-testing-in-xcode ; https://developer.android.com/google/play/billing/integrate ; https://developer.android.com/google/play/billing/security ; https://developer.android.com/google/play/billing/test

## Riesame dei gate — 4 dicembre 2026
Le evidenze locali documentate nella checklist confermano il test StoreKit locale purchase/restore/refund e gli smoke sintetici Keychain/Keystore, non una transazione commerciale. FREE 3 / PRO 10 appartamenti, 29,99 EUR una tantum: prezzo futuro, non attivo. Il downgrade deve preservare accesso ai dati esistenti, backup e ripristino; le prove sintetiche precedenti sono positive, la prova fisica resta aperta. Android commerciale rimane fail-closed fino a validazione reale autorizzata; non introdurre fallback permissivi. Nessun acquisto, nuovo servizio, pubblicazione o modifica applicativa in questo consolidamento. Revisione documentale, non audit indipendente né certificazione end-to-end. Gate NO-GO invariato.

## Audit statico codice FREE/PRO — 4 dicembre 2026
- `native/license-policy.mjs`: FREE_LIMIT=3, controlli mutazioni avanzate e ripristino backup; `canAddUnit` e `mutationAllowed` non applicano un massimo PRO di 10 in questo livello. Verificare anche il gate commerciale generato e UI prima di qualificare la discrepanza come bug end-to-end. Nessuna modifica applicativa preventiva.
- `native/license-bridge.mjs`: contatore generation impedisce risposte asincrone obsolete; errori di refresh revocano lo stato locale. `licenseState` accetta solo entitlement test, non production.
- Swift: Keychain ThisDeviceOnly, verifica valore, debug-only; StoreKit verifica prodotto non consumabile, ambiente xcode, revoca e upgrade. Acquisto esplicitamente rifiutato. XCTest usa SKTestSession e currentEntitlements, non Product.purchase/AppStore.sync.
- Java: HMAC AndroidKeyStore, confronto constant-time, transizioni simulate e gate debuggable; query Play read-only senza sblocco, acknowledge o acquisto. Nessun test Android rilanciato.
- NO-GO commerciale invariato; nessun costo o acquisto reale, dati e backup intatti. Audit statico parziale, non indipendente.

## Chiusura runtime iOS consolidato e coerenza limite PRO — 4 dicembre 2026
- SHA `4e0f7fd7c94d78cb65e94ce69d90d0c5a9778c71`, [run 47298667677 / job 144924421185](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47298667677/job/144924421185): SUCCESS. Log verificati: XML/DER Mach-O x86_64 PASS; JSON first ok=true 20 controlli, restart ok=true 21 controlli. Acquisto sintetico, rifiuto entitlement alterato, persistenza Keychain, restore, downgrade FREE, contabilità/allegati preservati, backup cifrato compatibile PWA, password errata rifiutata, licenza esclusa dal backup. XCTest testLocalPurchaseRestoreRefund PASS (3.284 s), TEST SUCCEEDED. Avvisi trustd -34018 in diagnostica non bloccanti; nessun difetto applicativo dimostrato. Android job 144924423609 SKIPPED.
- Audit limite PRO: `index.html` MAX_UNITS=10, validUnits, apertura form, pulsante e submit applicano già il limite; entrambi i bridge nativi esportano la policy condivisa, commercialHTML preserva i gate. La policy condivisa consentiva invece canAddUnit(10,true) e mutationAllowed oltre 10: incoerenza difensiva confermata, non bypass end-to-end dimostrato. Allineata policy a 10, mantenuto limite FREE 3 e accesso/modifica dati storici dopo downgrade. Aggiunti test unitari 9/10/11, mutazioni e conservazione dati; smoke nativo controlla limite PRO. npm test nel job iOS prima della build. Nuovi esiti da verificare, non anticipati. Nessun acquisto reale, deploy, merge main, nuovo modulo o costo aggiuntivo; nessuna modifica formato dati/backup.
