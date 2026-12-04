# Progetti nativi – candidato 1.0, non distribuito

Architettura: Capacitor 8, sorgente unica index.html, bundle locale www generato da build-web.mjs. Nessun server.url, nessun accesso al gestionale remoto. Il progetto PWA rimane invariato. Il bundle ID provvisorio it.condominiominimofacile.app va confermato prima di firmare; non modificarlo dopo distribuzione senza un piano di migrazione.

## Generazione e compilazione
Node 22+, Python 3 con Pillow 13.0.0. Android: JDK 21, SDK 36 e Android Studio compatibile; iOS: macOS, Xcode 26+, Ruby xcodeproj. Versioni dirette pin; package-lock versionato da CI; da rigenerare e validare dopo modifiche alle dipendenze. Non usare aggiornamenti automatici senza regressione. 
```
cd native
npm ci
npm test
python3 -m pip install Pillow==13.0.0
npm run android
cd android && ./gradlew assembleDebug
```
Su macOS, da native: npm run ios (genera progetto Xcode e risorse); aprire ios/App/App.xcodeproj o compilare per simulatore con il workflow. Le cartelle generate non sono sorgenti canoniche; non sovrascrivere progetti con modifiche manuali senza salvare le patch. CI genera entrambi da zero, senza firma distribuzione né account; Android debug APK non è un AAB di produzione e iOS simulatore non installabile su iPhone fisico.

## Dati e integrazioni
- localStorage e IndexedDB del WebView persistente, sandbox per app. Nessuna migrazione automatica dal browser. Il formato .cmfbackup esistente è mantenuto; import tramite selettore file del sistema in WebView; verifica su dispositivi fisici necessaria, anche per WebCrypto su schema capacitor.
- Esportazioni (backup cifrato, JSON, allegati, XLSX/CSV/ZIP e ICS) passano al filesystem temporaneo e foglio condivisione nativo. File scritti in chunk, verifica dimensione e nome sicuro. Cache privata fino alla successiva apertura dopo 24 ore (OS può eliminarla prima); nessun upload. Non considerare condivisione come conferma di salvataggio: il backup completo chiede conferma esplicita, preservando il promemoria se annullato. File non cifrati restano non cifrati; avvertire prima di condividerli. Controllare accesso al file da app destinataria.
- Riepilogo nativo via share sheet, apertura WhatsApp/tel tramite AppLauncher con URL ammessi, verifica del destinatario e blocchi di demo e cambio titolare preservati. La stampa PDF mantiene il percorso web esistente; compatibilità WebView, stampa nativa, anteprima PDF, picker .cmfbackup, foto e condivisione vanno collaudati; nessuna affermazione di parità completa.
- Android: allowBackup=false e cleartext disabilitato; iOS: privacy manifest preliminare (Filesystem C617.1). Dati locali non cifrati dall'app; backup OS iOS, file temporanei e comportamento WebView richiedono audit. Nessun accesso al filesystem condiviso eccetto azioni esplicite dell'utente.
- Icona iOS 1024 senza alpha ottenuta dalla risorsa 512 del prodotto (non ridisegnata), launcher Android e splash da asset esistenti, da verificare visivamente.
- Store: metadati in store-metadata.json, URL privacy/support e identità sviluppatore lasciati null fino ad approvazione. Prima di firma: audit dipendenze/SDK, privacy manifest effettivo, esportazione crittografica, Data Safety/App Privacy, test fisici, screenshot, conformità 4.2 Apple. Nessun acquisto e nessuna submission.

## Native document bridge (candidate 2)
Local Swift/Java plugin for print and file preview, registered during project generation. Native print accepts only sanitized report markup with no remote assets; Android uses an isolated WebView (no script/network/file/content access) and PrintManager, iOS uses UIMarkupTextPrintFormatter and UIPrintInteractionController. PDF/images preview via Quick Look or Android ACTION_VIEW with temporary read-only FileProvider permission; if no viewer, use explicit share. File chooser accepts all types for encrypted backups so .cmfbackup remains selectable; existing size, crypto and structural checks still apply. Verify native print rendering/pagination, external viewer and file providers on real devices. No changes to accounting schema or PWA.

## FREE/PRO, release gates (test candidate)
Product ID cmf_pro_lifetime, non-consumable, proposed 29.99 EUR once. FREE up to 3 apartments, PRO all advanced functions up to existing technical limit 10. Native build limits new units, advanced writes, custom allocation creation and Excel export; read, plain/complete backup and restore, CSV and base PDF remain accessible. Existing units, documents and ledger are not truncated or erased on downgrade. The license is stored separately from backups. Native debug simulation persists on same installation; no cross-device or cross-store transfer. StoreKit local configuration and Play Billing query are test scaffolding; no real purchase or acknowledgement, a commercial offline-cache prototype exists but is disabled (empty pinned key, no authenticated transport and JS gate rejects Android PRO). No production verification enabled. Production build must not display simulation as real PRO. PWA stays unchanged as preview: before commercialization restrict full web preview or establish web entitlement model. StoreKit simulator local testing, Play Console license tester configuration, real receipt verification, acknowledgement/revocation, localized store price and release approval are separate gates. No accounts purchased or store submission.

## Avvio fisico aggiornato — 4 dicembre 2026
Seguire [AVVIO-COLLAUDO-FISICO.md](../AVVIO-COLLAUDO-FISICO.md) per i pacchetti esatti, firma personale e prerequisiti; non rilanciare CI o npm test per la sola installazione fisica. Il comando npm ci usa il lock registrato; non cambiare identificativi o provisioning per aggirare errori. Nessun acquisto o pubblicazione.
