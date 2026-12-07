# Avvio operativo del collaudo fisico — 4 dicembre 2026

**GO per test sintetico su dispositivi dedicati; NO-GO per vendita e pubblicazione.**
Non costituisce verbale di collaudo. Non contiene credenziali, chiavi o dati reali. Nessuna nuova CI, nessuna distribuzione pubblica. Il protocollo completo F01–F27 resta in [COLLAUDO-DISPOSITIVI.md](COLLAUDO-DISPOSITIVI.md).

## Baseline da usare
- Sorgenti delle build: c39ba5041c924c01662b0e253064be45fecd3ae6.
- Commit con lockfile corrispondente registrato: 0f4d2a5bcd3cb65bdeef17edc99a80bf8f2d9733 (solo registrazione del lock rispetto ai sorgenti).
- SHA-256 lockfile: 94761cdd7a1b22e23437f11e89d68b2b8732ab12cbc6b0e2ac7dec57bb9b2add.
- Toolchain iOS osservata in CI: Xcode 26.3 (17C529), SDK iphoneos 26.2, Node 22.23.2, npm 10.9.8, Python 3.12, Pillow 13.0.0, xcodeproj 1.28.1. Tar risolto 8.0.2.
- Build Debug e audit corretti: [workflow 47365173972](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47365173972). Audit nativo: [47366399456](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47366399456), 71 query OSV senza match; non è garanzia di sicurezza assoluta.
- Non usare l'anteprima GitHub Pages su main per validare questa baseline. Non usare l'APK precedente alle correzioni. Non utilizzare l'archivio condominiale reale.
- Gli artefatti Debug attuali risultano disponibili e non scaduti il 4 dicembre 2026; scadenza prevista 3 gennaio 2027. Conservarne localmente copia e hash, senza pubblicarli altrove.

## Android: installazione gratuita del pacchetto già compilato

1. Scaricare [cmf-physical-android-debug](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47365173972/artifacts/15857155484) da GitHub. L'artefatto ZIP ha digest SHA-256 4d6fcad087f99ee754638675928e29fee39dc09bf7db657fd7c71265b3e8bb72.
2. Estrarre app-debug.apk. Su Windows PowerShell, nella cartella estratta:

~~~powershell
Get-FileHash .\app-debug.apk -Algorithm SHA256
~~~

Valore atteso: 2530e3651c8cfb94eca5f5436448e6d163e229b36fb0732f34b2e59877e6207d. Se diverso: STOP. Il report apksigner del pacchetto attesta firma Debug v2; non è la firma di pubblicazione.
3. Usare preferibilmente un telefono dedicato o un profilo Android separato senza dati reali. Controllare che non sia già presente un'installazione di Condominio Minimo Facile con dati da preservare. Non disinstallare, non usare clear data, non forzare sostituzioni.
4. Trasferire l'APK via USB o altro canale privato e aprirlo nel gestore file. Se necessario, consentire temporaneamente l'installazione da quella specifica sorgente e disattivarla al termine. Non disabilitare Play Protect o protezioni di sistema per aggirare un blocco. Se l'installazione è impedita dal sistema o dalla firma, registrare l'errore esatto.
5. Alternativa gratuita su PC con Android SDK Platform-Tools: collegare il solo dispositivo dedicato via USB, autorizzare il debug sul telefono; controllare il seriale localmente senza pubblicarlo, verificare che il pacchetto non sia già installato e usare adb install app-debug.apk (senza -r o -d). Disabilitare debug USB quando non serve più. Se il dispositivo appartiene a un altro profilo o ci sono più dispositivi, fermarsi e selezionare esplicitamente quello di test.
6. Aprire l'app, verificare archivio vuoto e schermata FREE. Usare esclusivamente simulazione PRO della build Debug. Nessuna Play Console, carta di credito, account di pagamento o nuovo acquisto è necessario.

## iPhone: firma personale gratuita con Xcode

Il [pacchetto iOS Debug device unsigned](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47365173972/artifacts/15856202635) è un artefatto compilato per iphoneos, non un IPA già installabile. Il digest ZIP esterno è 4a08d6b59c65f5faec764afeb48048959dacb8b26988199a958237a555e69b30; ZIP interno cmf-ios-device-debug-unsigned.zip: 4e954b34a9927adfdb4a4fb1a6d7c431601b0f8d6b9869980f5c6e9009429145.

Percorso consigliato: rigenerare il progetto da sorgenti bloccati su un Mac già disponibile e firmarlo con il normale flusso Xcode. Non usare la firma ad hoc del simulatore, non rimuovere entitlements di sicurezza, non installare profili di terzi e non fornire password Apple o codici 2FA a terzi. Windows da solo non dispone di Xcode; se non è disponibile un Mac compatibile, il collaudo nativo iPhone resta BLOCCATO, senza acquistare hardware o servizi.

1. Installare gratuitamente Xcode compatibile con il Mac e la versione iOS del telefono. Preferire la versione CI 26.3 se compatibile; se il dispositivo richiede una versione più recente annotare la differenza di toolchain, senza dichiarare equivalenza binaria. Preparare Git, Node 22, npm, Python 3.12, Ruby/xcodeproj. Non acquistare un Developer Program.
2. Aprire Terminale su Mac e creare una copia nuova, non sovrascrivere un progetto già usato:

~~~bash
git clone --branch ci/ios-runtime-consolidation --single-branch https://github.com/mcpalese-ux/condominio-minimo-facile.git cmf-collaudo
cd cmf-collaudo
git checkout --detach 0f4d2a5bcd3cb65bdeef17edc99a80bf8f2d9733
git rev-parse HEAD
cd native
shasum -a 256 package-lock.json
~~~

Confrontare SHA e hash con la baseline sopra. Se non coincidono, STOP. Non usare npm install o aggiornamenti automatici. Il progetto nativo generato non va committato.

~~~bash
node --version
npm --version
xcodebuild -version
python3.12 -m venv .venv
.venv/bin/python -m pip install Pillow==13.0.0
ruby -rxcodeproj -e 'puts Xcodeproj::VERSION'
~~~

Se manca xcodeproj, installare gratuitamente la gem 1.28.1 in un ambiente Ruby locale compatibile e renderla visibile al comando ruby; se l'ambiente non è compatibile, registrare BLOCCATO senza forzare. Non condividere la directory .venv. Proseguire solo dopo verifica degli strumenti:

~~~bash
npm ci --no-audit --no-fund
CMF_EDITION=test PYTHON="$PWD/.venv/bin/python" npm run ios
open ios/App/App.xcodeproj
~~~

Non eseguire npm test o riavviare la CI: questa rigenerazione locale serve solo per firmare e installare sul dispositivo. Verificare che lo schema sia App, configurazione Debug, senza il flag --cmf-storekit-local-test. Lo schema separato StoreKit locale non è necessario per F15/F27.
3. In Xcode > Settings > Apple Accounts, accedere personalmente con l'Apple Account. Selezionare target App > Signing & Capabilities > Automatically manage signing > Personal Team. Bundle ID previsto it.condominiominimofacile.app. Se il bundle ID è indisponibile o una capability non è consentita, fermarsi e registrare il messaggio; non alterare il bundle ID di produzione o la policy Keychain. Eventuale ID di test separato va approvato e annotato perché cambia l'identità app/Keychain.
4. Collegare iPhone, sbloccarlo, autorizzare il Mac e attivare Modalità sviluppatore se richiesto (Impostazioni > Privacy e sicurezza > Modalità sviluppatore, seguire conferma/riavvio del sistema). Selezionare il telefono in Xcode come destinazione, quindi Run (Cmd+R). Non usare Archive/Distribute/Upload, non acquistare certificati. Se c'è già un'app con dati reali, non procedere all'installazione sopra di essa.
5. Registrare esito firma, installazione, apertura, licenza simulata e persistenza dopo riavvio (solo archivio sintetico). Il codice Swift usa Keychain generico con kSecAttrAccessibleWhenUnlockedThisDeviceOnly, senza richiesta di access group condiviso esplicito; non modificare l'isolamento per superare una difficoltà di provisioning.
6. Limiti Personal Team documentati da Apple: 10 App ID e 3 dispositivi registrabili con scadenza 7 giorni; fino a 3 app per dispositivo; profilo di provisioning 7 giorni. Ripetere la firma/installazione quando scade, con la stessa identità se possibile. Prima della scadenza esportare e verificare un backup cifrato di test. Non presumere che reinstallare preservi dati o Keychain; non cancellare l'app per risolvere la scadenza. Nessun TestFlight/App Store con questa procedura.

## Primo giro di collaudo: priorità
Il protocollo F01–F27 resta la fonte dei risultati attesi. Eseguire in ambiente dedicato; F01/F14 specifici PWA richiedono origine isolata e non sono una prova nativa. Non usare main per convalidare la release candidate.
- Prima apertura: archivio vuoto, offline dopo inizializzazione, navigazione, orientamento, permessi.
- FREE: creare 3 unità, tentare la quarta e verificare il blocco.
- PRO sintetico: attivare tramite Altro > PRO / Simula acquisto PRO (solo Debug), creare la quarta unità e svolgere lo scenario contabile F02–F08/F22; su archivio test separato raggiungere 10 e tentare la undicesima (F27).
- Verificare documenti, apertura PDF, picker, stampa, condivisione annullata, backup con password errata, backup valido e ripristino su secondo ambiente dedicato; conservare originale fino alla quadratura.
- Chiudere e riaprire, riavviare telefono, modalità aereo; verificare persistenza licenza sintetica e archivio; effettuare downgrade, confermare che contabilità, allegati e backup non vengono cancellati.
- F16 (build commerciale esatta), F25 (store reale/sandbox remoto autorizzato) e parte commerciale F26 restano BLOCCATI. Non fare acquisti. Le verifiche locali StoreKit XCTest già superate non devono essere duplicate.

Verbale: data/ora, piattaforma, modello, versione OS, commit sorgenti, hash lock, hash pacchetto, edizione, modalità firma, ID Fxx, esito PASS/FAIL/BLOCCATO/N.A. motivato, evidenza e note. Screenshot solo dati sintetici, oscurare account, UDID, token e dati personali. Se un test fallisce, conservare l'archivio, registrare il difetto, non ripetere a caso e non pubblicare. Nessuna prova fisica dichiarata eseguita.

## Fonti ufficiali verificate il 4 dicembre 2026
- Apple, Personal Team: https://developer.apple.com/it/help/account/basics/about-your-developer-account/
- Apple, avvio su dispositivo: https://developer.apple.com/documentation/xcode/running-your-app-on-simulated-or-physical-devices
- Apple, Developer Mode: https://developer.apple.com/documentation/xcode/enabling-developer-mode-on-a-device/
- Apple, StoreKit locale: https://developer.apple.com/documentation/xcode/setting-up-storekit-testing-in-xcode
- Android, ADB: https://developer.android.com/tools/adb?hl=it

## Distinzione baseline commerciale — 5 dicembre
Il nuovo artefatto iOS Release unsigned 15918158899 (run 47486860166, source 4cf2ce9, build 1.0 (1)) è diverso dalla baseline Debug gratuita sopra. SHA256 ZIP esterno b057a40a1bb95dc32f40ed58023e6d960dd32da3df5115beb15eb9715436217f. Non è installabile senza firma e non sostituisce F01–F27. Per il primo collaudo gratuito continuano a valere le istruzioni Debug già predisposte; non disinstallare l'app o sovrascrivere dati. Il nuovo AAB commerciale, se prodotto, è unsigned, non adatto a installazione fisica o invio allo store.

## AAB commerciale disponibile (5 dicembre)
- [47489100603 / 145577504452](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47489100603/job/145577504452) SUCCESS; bundleRelease, ispezione e upload conclusi. [Artefatto 15919384208](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47489100603/artifacts/15919384208), scadenza 4 gennaio 2027, ore 06:30 UTC. Nessun nuovo workflow o collaudo necessario per registrare il risultato.
- Scaricato e verificato localmente: ZIP SHA256 3ad0883715852e7c21726dcc893add400be97a876225e45bf4638a8abac455dc coincide con GitHub; AAB interno cmf-1.0-commercial-UNSIGNED-NOT-FOR-STORE.aab (3856000 byte) SHA256 99d36c865d1cfedc4656e97db79a35a5b5ba7089e1cbce63f2807b304fdac2c9 coincide con manifest. ZIP e AAB integri; BundleConfig.pb e base/manifest/AndroidManifest.xml presenti; nessuna voce firma JAR RSA/DSA/EC/SF. Report CI conferma assenza fixture e gate acquisti disabilitato. Non è verifica della firma finale né collaudo su dispositivo.
- Entrambi i pacchetti commerciali iOS/Android unsigned sono ora disponibili dalla stessa sorgente. NO-GO vendita/invio. Per il collaudo fisico gratuito usare la baseline Debug già disponibile nel run 47365173972, non l'AAB; non sovrascrivere archivi o app già presenti. iPhone necessita Mac/Xcode e firma personale autorizzata. F01–F27 non eseguiti fisicamente; nessun dispositivo collegato o accesso alle console, nessun acquisto e nessuna nuova CI. Configurazione commerciale reale ancora da completare: identità licenza, provider di sessione, gate PRO Android, endpoint, chiavi/token, RTDN, store e metadati definitivi. Nessun merge in main.

## 7 dicembre 2026 — candidata Android account recovery verificata
- [Workflow 47551395009, tentativo 2](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47551395009): SUCCESS. Il tentativo 1 era bloccato da HTTP 429 Maven Central prima del test; ripetuto esclusivamente il job fallito e il packaging dipendente non ancora eseguito. Job 146512415904: BUILD SUCCESSFUL 08:57:22 UTC; 1 nuovo test accountScopedRecoveryPreservesSequencesAndRejectsLateResponses su emulatore API35, concluso 08:59:33 UTC; BUILD SUCCESSFUL 08:59:34 UTC. [Evidenza 16043888709](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47551395009/artifacts/16043888709), SHA256 ZIP 094e2e2c9b63048602e9055bf56ed42c2ddcf95486992b9452d0ed34c1454cc7, scadenza 7 marzo 2027. Nessun errore applicativo osservato in questo nuovo collaudo.
- Job 146514624040: bundleRelease SUCCESS 09:01:57 UTC, ispezione e upload SUCCESS. [AAB aggiornato, artifact 16043619705](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47551395009/artifacts/16043619705), scadenza 6 gennaio 2027 09:01 UTC. Sorgente immutabile b0bdf54a2ee45d0d3d87f882285c8f72f753fa41, versione 1.0, build 1, package it.condominiominimofacile.app, lock SHA256 94761cdd7a1b22e23437f11e89d68b2b8732ab12cbc6b0e2ac7dec57bb9b2add.
- Verifica locale indipendente del file scaricato: ZIP 4244086 byte SHA256 449836e20077c442c114ed7841b3523a0a5bb6c7f62b8972397aea75e36a51c1 coincide con GitHub; AAB interno 4407450 byte SHA256 729fbfe188c379b471081a196e2aa71af9aeefd710231b5f6733641663f81ff3 coincide con manifest e log CI. CRC integri per entrambi, BundleConfig.pb e manifest binario presenti, due DEX, nessuna voce firma JAR, assenza marker e asset fixture controllati, presenza nei DEX di Credential Manager provider e slot recupero account v2, acquisto UI disabilitato. Metadati versione ricavati dal manifest merged e report Gradle, non decodifica indipendente manifest protobuf. Sostituisce precedente AAB come candidata tecnica Android, non come release pubblicabile.
- NO-GO vendita: autenticazione Google reale, acquisti e gate PRO Android disabilitati; endpoint, Client ID e trust anchor non configurati. Serve configurazione server reale, identità/credenziali, audit aggiornato dipendenze native aggiunte, privacy/supporto/titolare, firma, sandbox ufficiale e collaudo fisico. Recupero account perso definitivamente attraverso Google/supporto, nessun trasferimento automatico. iOS unsigned precedente invariato e da collaudare fisicamente. AAB unsigned non installabile direttamente; non sovrascrivere app/archivi reali. Nessun test duplicato, nuovo servizio a pagamento attivato, acquisto reale, deploy, pubblicazione o merge main. Commit documentale [skip ci].
