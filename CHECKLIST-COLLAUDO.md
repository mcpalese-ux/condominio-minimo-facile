# Collaudo pre-rilascio – PWA Condominio Minimo Facile

## Evidenze CI – 3 dicembre 2026
Commit verificato: `d4ee801f7493be4b3d6e9e4f7d11f11dd27d1362`. Evidenze riferite esclusivamente a quel commit; le correzioni successive richiedono nuovo collaudo.
| Controllo | Esito |
|---|---|
| [Regressione contabile e scenario annuale](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47075133285) | Superato; 360 € spese, 255 € incassi, 280 € pagati, 80 € insoluti fornitori, 75 € cassa; saldi +30/0/−45/−90 € |
| [Chromium mobile](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47075133209) | 211 controlli PASS; 29 schermate senza overflow, riaperture gennaio/luglio/dicembre, 12 ricorrenze senza duplicati, backup cifrato, password errata senza scritture, ripristino allegati, offline e aggiornamento PWA |
| WebKit mobile (stesso workflow) | 17 controlli PASS prima del timeout su categoria nuova spesa; suite NON superata |
| [Pacchetto web e CSP](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47075133209) | Superati |
| [Validatore commerciale locale](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47072524087) | Superato sul precedente commit 007ff87; non equivale a verifica store reale |
| [Native candidate](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47075133641) / [runtime](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47075133273) / [commerciale](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47075133293) | In coda al momento della verifica; nessuna certificazione |
| [Distribuzione PWA](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47075130904) | Superata; non costituisce rilascio stabile |
Correzione in questa revisione: pulsanti espliciti con aria-expanded per opzioni di spese e incassi, test di apertura reale del pannello. Esito della nuova CI da verificare. Nessuna pubblicazione store, acquisti disabilitati.

## Dispositivi fisici (da compilare)
Registrare modello, versione OS/browser, data, commit installato, esito e schermata dell'eventuale errore. Usare esclusivamente dati di prova.
| Prova | iPhone Safari / PWA | Android Chrome / PWA |
|---|---|---|
| Aprire URL HTTPS, installare, riaprire dall'icona | ☐ | ☐ |
| Verificare assenza di zoom involontario, overflow, pulsanti coperti | ☐ | ☐ |
| Configurare due appartamenti senza millesimi, registrare spesa 100 €, quote 50 € | ☐ | ☐ |
| Registrare acconto 20 €, residuo 30 €, controllare saldo | ☐ | ☐ |
| Inserire millesimi effettivi 600/400, verificare riparti storici invariati | ☐ | ☐ |
| Aprire WhatsApp con destinatario e testo corretti, non inviare durante il test | ☐ | ☐ |
| Aggiungere PDF e foto, aprire anteprima, scaricare, stampare PDF | ☐ | ☐ |
| Esportare backup cifrato, conservare file e password separatamente | ☐ | ☐ |
| Aggiungere un documento, verificare promemoria backup | ☐ | ☐ |
| Disattivare rete, riaprire app, registrare movimento e leggere allegato | ☐ | ☐ |
| Riattivare rete, aggiornare PWA, verificare dati e allegati | ☐ | ☐ |
| Ripristinare backup in ambiente nuovo, verificare importi, file, password errata | ☐ | ☐ |
| Verificare leggibilità con testo ingrandito e lettore schermo | ☐ | ☐ |
| Verificare dispositivo di fascia bassa, limiti spazio/memoria e comportamento errore | ☐ | ☐ |

## Limiti e gate
- Il modello è locale, non un sistema multiutente. Non aprire più schede per scritture concorrenti; il controllo conflitti localStorage non è una transazione tra schede.
- I dati locali non sono cifrati; il backup completo usa AES-GCM/PBKDF2. Il file esportato è protetto, la password non è recuperabile. La PWA su GitHub Pages condivide l'origine con altri progetti dello stesso host: prima della commercializzazione valutare un'origine dedicata per isolamento degli archivi.
- Il ripristino contabile e gli allegati usano due archivi distinti, quindi non sono atomicamente sostituiti insieme. Conservare il dispositivo originario fino a verifica del ripristino.
- CSP con hash del solo script inline, nessun servizio esterno caricato; aggiornare con `node tests/check-csp.cjs --write` a ogni modifica JS, CI controlla il digest.
- Le istruzioni e i test browser non dimostrano installazione su dispositivo fisico, accessibilità completa o sicurezza indipendentemente certificata.
- Nessun tag stabile prima di workflow verdi sul commit esatto, test fisici e revisione indipendente di sicurezza.

## Aggiornamento evidenze sul commit 9a87456 (3 dicembre 2026)
| Controllo | Evidenza |
|---|---|
| [Regressione](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47076740955) | Superata; scenario annuale confermato |
| [Browser](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47076740815) | Chromium 211 PASS; WebKit 17 PASS e timeout su visibilità categoria; workflow non superato |
| [Build Android commerciale](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47076741003/job/144149842561) | Compilazione APK Release non firmato e ispezione marker simulazione superate |
| [Build Android debug](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47076741969/job/144149834352) | Superata |
| [Runtime nativo](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47076741047) | Android in corso, iOS in coda alla verifica |
| Build iOS | In coda; nessuna certificazione |
| [PWA](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47076736926) | Distribuzione riuscita |
Correzione successiva: categoria e data spesa direttamente visibili, nuovo controllo browser sulla visibilità dei campi. Non ancora validata. Nessun tag stabile.

### Ulteriori evidenze acquisite dopo il commit 1c16a41
- [Android runtime sul codice 9a87456](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47076741047/job/144149831863): esito positivo in entrambe le fasi first/restart (20 controlli ciascuna). Verificati Keystore di test, rifiuto alterazione, persistenza dopo riavvio del processo, downgrade FREE, contabilità e allegati conservati, backup cifrato compatibile PWA, password errata, ripristino byte allegato, licenza esclusa dal backup. Non è verifica commerciale con ricevute reali né prova su telefono fisico.
- [Regressione 1c16a41](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47077519605): superata. [Browser 1c16a41](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47077519566): in corso; nessuna promozione RC. Le build sul nuovo SHA restano da verificare.
- [Workflow commerciale 9a87456](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47076741003): annullato dopo nuovo commit, ma job Android completato con successo prima dell'annullamento; iOS annullato senza esito. Nessuna certificazione iOS.

## Consolidamento evidenze UX Slim – 3 dicembre 2026
Codice applicativo verificato: `1c16a41d1c223b2643ed4c458251db8df8f4664b`; successivo commit documentale `2dcfd934180afa8672c68c666c9d8fe279b9f84b`.
| Gate | Esito documentato |
|---|---|
| [Release verification 1c16a41](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47077519566) | PASS: 419 controlli browser (212 Chromium mobile, 207 WebKit mobile), compresa la correzione dei campi essenziali, le 29 schermate, il backup cifrato e il ripristino degli allegati. CSP e pacchetto web verificati. |
| [Release verification 2dcfd93](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47077622838) | PASS: 419 controlli browser riconfermati. |
| [Regressione 2dcfd93](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47077622754) | PASS: scenario annuale 4 appartamenti, 360 EUR spese, 255 EUR incassi, 280 EUR pagamenti, cassa 75 EUR. |
| [Android debug 1c16a41](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47077519962/job/144152513739) | PASS compilazione. |
| [Android commerciale 1c16a41](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47077519513/job/144152518726) | PASS compilazione unsigned Release e ispezione marker simulazione. |
| [Android runtime 1c16a41](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47077519576/job/144152511716) | In corso all'ultima interrogazione; evidenza precedente positiva su 9a87456, non trasferita come PASS al nuovo commit. |
| [iOS debug](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47077519962/job/144152513079), [iOS runtime/Keychain](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47077519576/job/144152511287), [iOS commerciale](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47077519513/job/144152518099) | In coda; nessuna conclusione disponibile. WebKit mobile non equivale a runtime nativo. |
| [PWA 2dcfd93](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47077619785) | Distribuzione riuscita. |
Stato: UX Slim web verificata automaticamente, RC multipiattaforma NON promossa a stabile. Nessun errore applicativo nuovo documentato nei job conclusi; nessuna modifica al codice per ipotesi. Restano gate iOS, runtime Android aggiornato, collaudo fisico (COLLAUDO-DISPOSITIVI.md) e revisione indipendente sicurezza. Acquisti reali disabilitati; nessuna pubblicazione store.

## Validazione nativa – aggiornamento 3 dicembre 2026
- [Release verification 3ef7094](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47078085317): PASS, 419 controlli (212 Chromium, 207 WebKit), terza conferma consecutiva sul codice applicativo invariato. [Regressione](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47078085562) e [Pages](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47078082089) superate.
- [Android runtime 1c16a41](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47077519576/job/144152511716): PASS, 20 controlli first + 20 restart. Confermati Keystore di test, rifiuto alterazione, persistenza dopo riavvio del processo, downgrade FREE, conservazione contabilità e allegati, round trip cifrato, password errata, licenza esclusa dal backup. [APK Debug di prova](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47077519962/artifacts/15704429592) disponibile. Non costituisce prova di acquisti reali.
- iOS Debug, commerciale e runtime/Keychain: ancora queued al controllo. Nessun errore di compilazione attuale documentato; nessuna correzione ipotetica e nessuna nuova esecuzione duplicata. Runner macOS da attendere; non è richiesta un'azione dell'utente per la coda.
- Interventi utente residui: collaudo su telefoni dedicati con dati sintetici secondo COLLAUDO-DISPOSITIVI.md; disponibilità di dispositivo/build iOS installabile autorizzata per collaudo nativo (simulatore non installabile); approvazione della politica commerciale e dell'infrastruttura solo prima di eventuale attivazione reale; revisione indipendente di sicurezza prima del rilascio stabile. Nessun acquisto, firma commerciale o pubblicazione autorizzati ora.
- Stato: web e Android automatizzati superati sul codice 1c16a41; RC multipiattaforma non definitiva finché iOS e gate fisici/sicurezza non conclusi. Dati e formato backup invariati.

## Stato consolidato del candidato – 3 dicembre 2026
Codice applicativo di riferimento: `1c16a41d1c223b2643ed4c458251db8df8f4664b`. Il confronto GitHub con `c0356648f5a7e0bc6e84249ebe47f1b04f10de17` conferma che l'unico file modificato è CHECKLIST-COLLAUDO.md.
| Gate | Esito e riferimento |
|---|---|
| Web e contabilità | PASS: [419 controlli riconfermati su c035664](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47078682893) (212 Chromium, 207 WebKit); quarta esecuzione positiva sul codice applicativo invariato. |
| Android Debug / Release unsigned | PASS su 1c16a41, inclusa ispezione commerciale. |
| Android runtime / Keystore di test | PASS su 1c16a41: 20 + 20 controlli first/restart, backup e downgrade senza perdita dati. |
| iOS Debug e runtime storici | PASS su **26b04407ffb0d4020305c73bcd0b075f71d195ec**: [build simulatore](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47056050482/job/144079565035), [runtime](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47056050498/job/144079565623). Persistenza e ripristino licenza sintetica, backup, allegati e downgrade verificati; non comprende il successivo test di alterazione licenza Keychain. |
| iOS Debug aggiornato | QUEUED: [job](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47077519962/job/144152513079). |
| iOS runtime/Keychain aggiornato | QUEUED: [job](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47077519576/job/144152511287). |
| iOS commerciale aggiornato | QUEUED: [job](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47077519513/job/144152518099). |
| Dispositivi fisici | Da collaudare con dati sintetici e archivio separato secondo COLLAUDO-DISPOSITIVI.md. |
| Attivazione commerciale reale | Non autorizzata; validatore locale di riferimento non equivale a verifica acquisti reali, il trasporto nativo e le credenziali/chiavi di produzione restano da configurare e validare prima dell'attivazione. |
**Decisione:** nessuna promozione a stabile. Nessun errore iOS corrente conclusivo, nessuna modifica applicativa, nessun rilancio duplicato. Nessun intervento dell'utente richiesto per i job in coda; prove fisiche, eventuale firma/installazione autorizzata e revisione indipendente di sicurezza sono gate distinti. Nessun costo o pubblicazione store autorizzato.

## Estensione build commerciale iOS – 3 dicembre 2026
- Commit CI `de2cc4c4363b4ec49dc2a57bf4e9aa13138feb28`: aggiunto target Release SDK iphoneos (generic/platform=iOS), firma disabilitata, ispezione marker simulazione, controllo piattaforma Mach-O, assenza firma e provisioning, archivio ZIP separato dal simulatore. Esito non ancora verificato; non equivale a installazione su dispositivo.
- Alla verifica: iOS Debug job 144152513079 e runtime/Keychain job 144152511287 ancora in coda; job commerciale precedente 144190232163 annullato, non fallito. Android Debug, runtime e commerciale PASS sul codice 1c16a41. Nessuna correzione applicativa ipotetica; dati e backup invariati. Nessun acquisto o pubblicazione store.

## Evidenze CI – 3 dicembre 2026, ore 13:02 CET
- [iOS Debug 1c16a41](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47077519962/job/144152513079) e [iOS commerciale de2cc4c](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47093071192/job/144206821115): CANCELLED, nessuno step eseguito; endpoint log restituisce 404 BlobNotFound. Workflow complessivi failure, senza difetto applicativo comprovato. Il target iphoneos e l'ispezione iOS restano non validati.
- [iOS runtime/Keychain](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47077519576/job/144152511287): ancora QUEUED.
- [Android commerciale de2cc4c](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47093071192/job/144206821422): PASS, compilazione unsigned e ispezione marker. [Regressione](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47093100502) e [Release verification](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47093100280) su 1b81cdd: PASS.
- Nessuna modifica applicativa, nessun rilancio duplicato, nessuna promozione a stabile. Monitoraggio mantenuto; causa specifica dell'annullamento non accertata. Nessun costo aggiuntivo o pubblicazione store.

## Recupero collaudi iOS annullati – 3 dicembre 2026
- I tre job macos-26 annullati senza assegnazione runner non costituiscono fallimento applicativo. Android commerciale, debug e runtime restano PASS sui rispettivi SHA documentati.
- Commit `3cd8e6a7e3054385ef2078a85bf19a29e2af103a`: workflow dedicato iOS-only su macos-15, Xcode 26.3 (Capacitor 8 richiede Xcode >=26.0), con Debug, runtime/Keychain e Release commerciale simulatore + iphoneos unsigned. Nessuna nuova esecuzione Android richiesta dal workflow. [Esecuzione 47104553242](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47104553242), stato queued, conclusione non disponibile. Nessun PASS iOS anticipato; nessun costo aggiuntivo, firma commerciale o pubblicazione store. Codice applicativo, dati e backup invariati.

## Evidenze fallback iOS – 3 dicembre 2026, ore 13:35 CET
- [Workflow iOS-only macos-15 / Xcode 26.3, run 47104553242](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47104553242), SHA 3cd8e6a: conclusione failure; tutti e tre i job CANCELLED senza runner assegnato né step eseguiti: [Debug](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47104553242/job/144246767672), [runtime/Keychain](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47104553242/job/144246767764), [commerciale](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47104553242/job/144246767158). Log di ciascun job non disponibili (404 BlobNotFound). Anche il precedente runtime macos-26 144152511287 risulta CANCELLED. Nessuna evidenza di incompatibilità Xcode o difetto applicativo; causa specifica dell'annullamento non accertata.
- [Regressione](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47104607157) e [Release 1.1 verification](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47104607128) su b60cdd8: PASS. Android già validato, nessuna duplicazione dei job Android nel fallback.
- Gate iOS aggiornati, Keychain/alterazione licenza/persistenza/downgrade e Release iphoneos unsigned ancora non validati. Nessun rilancio duplicato, nessuna modifica applicativa, nessuna promozione a stabile. Dati e backup invariati; nessun acquisto o pubblicazione. Blocco infrastrutturale non dimostrato definitivo; monitoraggio mantenuto.

## Recupero iOS sequenziale su Intel – 3 dicembre 2026
- Commit CI `f342e3a92efc1ba0127e65bd1a3ff9854b527ffe`: riutilizzato esclusivamente il workflow ios-fallback.yml, runner standard macos-26-intel, Xcode 26.3. Dipendenze obbligatorie Debug → runtime/Keychain → commerciale unsigned; un solo job iOS alla volta, nessuna duplicazione dei job Android. Runner standard gratuito per repository pubblici secondo https://docs.github.com/en/actions/reference/runners/github-hosted-runners.
- [Workflow 47128192676](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47128192676) al controllo: in_progress, conclusione non disponibile. Nessun PASS iOS anticipato. La causa dei precedenti annullamenti prima dell'assegnazione runner rimane non accertata. Codice applicativo, dati e backup invariati; nessun acquisto o pubblicazione store.

## Evidenza Intel e correzione generatore iOS – 3 dicembre 2026, 15:45 CET
- [Debug Intel 144330308157](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47128192676/job/144330308157): runner assegnato, Xcode 26.3 verificato, npm test 17/17 PASS. Fallimento effettivo in npm run ios: add-privacy-resource.rb, Default App scheme missing. Runtime e commerciale SKIPPED per dipendenze; nessuna compilazione Swift completata.
- Correzione mirata `5b549c52a393cefbe319ad27e2938c0077939c57`: crea schema App condiviso dal target effettivo solo se assente, prima della copia StoreKit locale; conserva schema esistente e separazione commerciale. `fa92cba862906e22a82f8b061709485433df0d67`: trigger del fallback esistente anche per modifiche al generatore. [Nuovo fallback 47130396095](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47130396095): queued, esito pendente. I workflow nativi preesistenti sono scattati automaticamente per il path native/**, senza rilanci manuali Android.
- Regressione e Release verification su 27f25a9 PASS; verifiche post-correzione ancora da confermare. Nessuna promozione a stabile, nessun acquisto, nessuna pubblicazione store; dati e backup invariati.

## Collaudo Intel dopo correzione schema – 3 dicembre 2026, ore 16:07 CET
- [Debug iOS 144338178606](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47130396095/job/144338178606), SHA fa92cba: PASS, generazione progetto e compilazione Xcode completate, [artefatto simulatore](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47130396095/artifacts/15733639029) presente.
- [Runtime iOS 144340495138](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47130396095/job/144340495138): preparazione e compilazione PASS; step `bash native/smoke/ios.sh` FAILURE, conclusione del job ancora pendente all'ultima interrogazione. Endpoint log 404 BlobNotFound; nessun report JSON runtime nell'elenco artefatti. Non è accertato se il difetto sia nel simulatore, nel lancio, nello script o nell'applicazione. Nessuna correzione ipotetica e nessun rilancio duplicato; gate commerciale non ancora avviato.
- Su 5b549c5 i tre job Android (debug, runtime, commerciale unsigned) sono PASS; i corrispondenti job macos-26 annullati senza step. Web e regressione su fa92cba e 65d9841 PASS. Dati e backup invariati; nessun acquisto, nessuna pubblicazione store, nessuna promozione a stabile.

## Correzione ambiente Keychain iOS – 3 dicembre 2026
- [Log runtime 144340495138](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47130396095/job/144340495138): compilazione e avvio app PASS; 9 controlli iniziali superati, primo acquisto sintetico fallito con "Keychain non disponibile.". OSStatus numerico non riportato dalla versione precedente; causa esatta non ancora confermata. La build runtime era priva di firma (CODE_SIGNING_ALLOWED=NO).
- Commit `5c9b373aba21acb80151740ef2c9a839baf435ab`: soltanto nel workflow iOS fallback, firma locale ad hoc per Debug simulatore, application-identifier e gruppo Keychain isolati di test, verifica codesign/entitlements prima dell'avvio; diagnostica OSStatus nel plugin generato e log securityd. Nessuna modifica al sorgente applicativo, nessun archivio alternativo, nessun indebolimento della verifica licenze; build Release commerciale iphoneos resta unsigned. [Nuovo workflow 47144124348](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47144124348), stato in_progress. Rilancio della catena iOS esistente (Debug, runtime, commerciale), nessun job Android richiesto. Correzione da confermare in CI; nessuna promozione a stabile, nessun costo o pubblicazione store, dati e backup invariati.

## Evidenza firma simulatore – 3 dicembre 2026, 17:08 CET
- [Workflow 47144124348](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47144124348), SHA 5c9b373: Debug PASS; [runtime 144390291549](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47144124348/job/144390291549) BUILD SUCCEEDED e firma ad hoc riuscita, ma entitlements estratti vuoti ({}) e assertion fallita prima del boot. Commerciale SKIPPED. Nessun nuovo OSStatus: Keychain non rieseguito. [Artefatto diagnostico](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47144124348/artifacts/15746366055).
- Commit `512d0228f0d6a8491e9350b89966f2afc3fb92fe`: applicazione esplicita degli entitlements locali tramite codesign dopo build, verifica firma e contenuto mantenute; solo app sintetica Debug simulatore. [Workflow 47147094202](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47147094202) queued. Nessun fallback insicuro, nessuna modifica applicativa, nessun job Android richiesto. Regressione e Release 1.1 su 9f0502d PASS; esiti post-correzione da confermare. RC non stabile, dati e backup invariati, nessun acquisto o pubblicazione store.

## Collaudo iOS: formato entitlements macOS 26 – 3 dicembre 2026
- [Runtime 144401647631](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47147094202/job/144401647631), SHA 512d022: BUILD SUCCEEDED, firma ad hoc esplicita completata; controllo plutil fallito con Unexpected character [ at line 1. Il simulatore non è stato avviato in questa esecuzione. Debug PASS, commerciale SKIPPED.
- Correzione CI `527945d68463764cea72cd4bd122f9772f1faeac`: estrazione degli entitlements con codesign --xml e conversione plutil in XML, come documentato da Apple (TN3125). Conservato il controllo esatto dell'identità e del gruppo Keychain. [Workflow 47149330496](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47149330496) stato in_progress. Keychain e Release commerciale ancora da validare; nessuna modifica applicativa, nessun job Android richiesto dal fallback, dati e backup invariati, nessuna pubblicazione store.

## Avvio simulatore e separazione entitlements – 3 dicembre 2026
- [Runtime 144411195205](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47149330496/job/144411195205), SHA 527945d: BUILD SUCCEEDED; firma e controllo XML PASS, boot simulatore completato, avvio negato con FBSOpenApplicationServiceErrorDomain code 1 (SBMainWorkspace). Keychain non raggiunto; commerciale SKIPPED. Artifatto diagnostico 15749109558: Security Framework e plist; nessun risultato di smoke. Il log Xcode dimostra che App.app.xcent era volutamente vuoto e App.app-Simulated.xcent conteneva già application-identifier e gruppo Keychain; entrambi XML e DER simulati erano linkati nel Mach-O. La successiva rifirma con entitlements iOS nell'host è la causa probabile del rifiuto, da confermare in CI.
- Commit `2c43af0e37e7b40aace5ead1d4178080ee7b05ef`: rimossa rifirma manuale con entitlements iOS; mantenuta firma ad hoc nativa Xcode. Verifica del Mach-O x86_64 (XML e DER simulati), controllo che iOS keys non siano nella firma host, tracciamento smoke e log SpringBoard, amfid, installcoordinationd, runningboardd, securityd e host amfid. Nessuna modifica applicativa, nessun bypass di sicurezza, nessun archivio alternativo. [Workflow 47155230010](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47155230010) stato in_progress. Collaudi iOS Debug/runtime/commerciale nella catena esistente; nessun rilancio Android. Conferma del runtime e della causa precisa ancora pendente. Nessun acquisto/servizio a pagamento, nessuna pubblicazione store; dati e backup invariati.

## Esito conclusivo collaudo iOS – 3 dicembre 2026
Il [workflow 47155230010](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47155230010) sul commit 2c43af0e37e7b40aace5ead1d4178080ee7b05ef è SUCCESS e sostituisce le precedenti esecuzioni annullate/fallite.
- [Debug 144427307945](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47155230010/job/144427307945): 17/17 test, BUILD SUCCEEDED.
- [Runtime 144430557033](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47155230010/job/144430557033): BUILD SUCCEEDED, verifica XML/DER Mach-O x86_64 PASS, nessuna chiave iOS riservata nella firma host. Smoke JSON ok=true in entrambe le fasi (20 controlli iniziali e 21 al riavvio). Acquisto sintetico PRO, rifiuto entitlement alterato, persistenza Keychain, ripristino licenza, downgrade FREE con conservazione contabilità/allegati, backup cifrato compatibile PWA, password errata rifiutata, licenza esclusa dal backup. [Report e diagnostica](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47155230010/artifacts/15752411797). La rimozione della rifirma manuale risolve il blocco osservato nel collaudo; non equivale a prova indipendente della causa interna SpringBoard.
- [Commerciale 144442245908](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47155230010/job/144442245908): Release simulatore e iphoneos arm64 BUILD SUCCEEDED, ispezione commerciale e verifica stato unsigned PASS. [Artefatto device unsigned](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47155230010/artifacts/15751474866), non installabile direttamente su iPhone senza firma.
- [Regressione](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47155230572) e [Release 1.1](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47155230137) PASS sul medesimo SHA; riconfermate su b090e01. Nessun ulteriore rilancio necessario. Gate CI iOS conclusi; restano collaudo fisico, revisione indipendente sicurezza e approvazione rilascio, firma/distribuzione e verifiche store reali se autorizzate in futuro. RC non stabile. Nessun acquisto reale, nessun servizio aggiuntivo acquistato, nessuna pubblicazione store; dati e backup invariati.

## Gate pre-commerciale – 3 dicembre 2026, ore 21:56 CET
- CI automatica iOS/Android e browser conclusa secondo evidenze sopra. Revisione statica pre-commerciale: [REVISIONE-PRECOMMERCIALE.md](REVISIONE-PRECOMMERCIALE.md). Nessuna nuova certificazione fisica o audit indipendente.
- [SCHEDE-STORE-IT.md](SCHEDE-STORE-IT.md): bozza futura monoutente, offline, FREE 3 / PRO 10, 29,99 EUR una tantum; non inviata, prezzo da impostare in console. [COLLAUDO-DISPOSITIVI.md](COLLAUDO-DISPOSITIVI.md): F01–F26, ancora da eseguire.
- **NO-GO commerciale**: acquisti reali non implementati/attivi, Android PRO disabilitato, firma e prove fisiche assenti, privacy/condizioni e supporto non definitivi, audit indipendente e versione da approvare. Nessuna modifica ai dati, al runtime o ai backup; nessun nuovo modulo, nessuna spesa autorizzata, nessuna pubblicazione store.

## FREE/PRO — test locali estesi, 3 dicembre 2026
- [LICENZE-PRECOMMERCIALE.md](LICENZE-PRECOMMERCIALE.md): scelta infrastrutturale e gate commerciali. StoreKit XCTest simulatore Debug con SKTestSession esplicito, acquisto/rilettura/rimborso locali; Android smoke pending/cancel/refund/revoke e validatore locale RSA/SQLite con prove scope/scadenza/offline. CI da confermare; nessun PASS anticipato.
- Build commerciali rimangono senza acquisto nuovo; Android PRO disabilitato. Nessun servizio o credenziale attivati, nessun acquisto reale, nessun nuovo modulo, dati e backup invariati. Il gate vendita rimane NO-GO fino a validazione licenze reali in sandbox autorizzata, collaudo fisico e revisione sicurezza.

## Esiti FREE/PRO – 4 dicembre 2026
- SHA d151ccb: [validatore](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47202928152/job/144599195108) 6/6 PASS; [Android runtime](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47202928151/job/144599195416) PASS, 23 controlli iniziali + 26 al riavvio (rete disattivata), pending/cancel/ripetizione acquisto/rimborso/riacquisto/revoca sintetici, ripristino licenza e archivio preservato. Android Debug e commerciale unsigned PASS rispettivamente nei job 144599195955 e 144599195187. I job macos-26 standard sono annullati, non nuovi difetti app.
- [iOS fallback 47202928249](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47202928249): Debug PASS; [runtime](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47202928249/job/144602648705) build, firma, entitlements, 20+21 smoke Keychain PASS. Solo il nuovo step StoreKit XCTest fallisce prima di eseguire il test: Multiple commands produce App.app/PlugIns/.xctest; Xcode exit 65. Commerciale fallback SKIPPED per dipendenza; precedente 47155230010 PASS. Evidenza [xcresult](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47202928249/artifacts/15772649516).
- Correzione del generatore test-only: PRODUCT_NAME e EXECUTABLE_NAME espliciti, preflight dei build settings FULL_PRODUCT_NAME ed EXECUTABLE_NAME prima del test. Nessuna modifica alle API acquisto o al codice runtime; esito del nuovo fallback da confermare. Nessun acquisto reale, servizio pagato, modulo o pubblicazione. Gate vendita resta NO-GO. I workflow generici possono ripartire automaticamente perché cambia un file native/**; nessun rilancio manuale Android.

## Consolidamento FREE/PRO – 4 dicembre 2026
- SHA `e739ecf`: [iOS fallback 47279448515](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47279448515) PASS. [Runtime 144862630233](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47279448515/job/144862630233): 20/20 first + 21/21 restart, Keychain, alterazione entitlement, ripristino, downgrade FREE, contabilità/allegati e backup cifrato preservati. XCTest testLocalPurchaseRestoreRefund PASS (SKTestSession locale, non transazioni reali). [Artefatti diagnostici](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47279448515/artifacts/15816153725).
- [Commercial unsigned 47279448507](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47279448507) PASS Android e iOS; iphoneos Release e ispezione binaria unsigned PASS anche nel fallback job 144871036817. [Native candidate](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47279448652), [regressione](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47279448495) e [release](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47279448521) PASS.
- [Runtime standard 47279448480](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47279448480): Android PASS, iOS ARM64 FAIL dopo build riuscita: "Keychain non disponibile." Il fallback Intel, con firma simulatore ed entitlement verificati, supera le stesse prove sullo stesso SHA. Il workflow standard non ha tale configurazione; resta un gate CI da allineare, non si dichiara PASS per ARM64. Nessun bypass o correzione applicativa ipotetica; nessun rerun duplicato. Nessun costo aggiuntivo, dati e backup invariati, acquisti reali non attivati, nessuna pubblicazione store. Gate commerciale NO-GO fino a licenze commerciali validate, collaudo fisico e revisione indipendente.

## Consolidamento runtime standard — 4 dicembre 2026
- Ramo tecnico `ci/ios-runtime-consolidation`, base `52bbf918012fb96895ab41d714b03827ec761df3`. Runtime standard incorpora integralmente il job iOS Intel/Xcode 26.3 verificato nel fallback, senza dipendenza dalla build Debug separata. Conservati firma ad hoc, verifica Mach-O XML/DER, diagnostica e XCTest StoreKit locale. Rimosso workflow fallback duplicato dal ramo; le esecuzioni storiche restano disponibili. Build candidate e commerciali indipendenti conservate; Android runtime invariato.
- Evidenze precedenti: [fallback PASS](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47279448515), [runtime standard precedente FAIL iOS / PASS Android](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47279448480), [commerciale PASS](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47279448507). Non equivalgono a una nuova CI sul ramo tecnico.
- Nessun trigger automatico aggiunto sul ramo tecnico, nessun merge/main o pubblicazione. Verifica del nuovo SHA pendente; nessun PASS anticipato. Gate vendita NO-GO: Apple acquisto/restore remoto non implementato, Android PRO commerciale fail-closed, validatore senza endpoint/chiave fidata, prove fisiche e revisione indipendente mancanti. Dati e backup non modificati.

## Validazione isolata iOS — 4 dicembre 2026
- Abilitato trigger push del runtime standard sul solo ramo tecnico aggiuntivo; job Android condizionato a main. Runner pubblico GitHub-hosted macos-26-intel standard, Xcode 26.3. Nessun altro workflow modificato o rilanciato manualmente. Esito del nuovo commit da rilevare; nessun PASS anticipato.

## Audit statico codice FREE/PRO — 4 dicembre 2026
- `native/license-policy.mjs`: FREE_LIMIT=3, controlli mutazioni avanzate e ripristino backup; `canAddUnit` e `mutationAllowed` non applicano un massimo PRO di 10 in questo livello. Verificare anche il gate commerciale generato e UI prima di qualificare la discrepanza come bug end-to-end. Nessuna modifica applicativa preventiva.
- `native/license-bridge.mjs`: contatore generation impedisce risposte asincrone obsolete; errori di refresh revocano lo stato locale. `licenseState` accetta solo entitlement test, non production.
- Swift: Keychain ThisDeviceOnly, verifica valore, debug-only; StoreKit verifica prodotto non consumabile, ambiente xcode, revoca e upgrade. Acquisto esplicitamente rifiutato. XCTest usa SKTestSession e currentEntitlements, non Product.purchase/AppStore.sync.
- Java: HMAC AndroidKeyStore, confronto constant-time, transizioni simulate e gate debuggable; query Play read-only senza sblocco, acknowledge o acquisto. Nessun test Android rilanciato.
- NO-GO commerciale invariato; nessun costo o acquisto reale, dati e backup intatti. Audit statico parziale, non indipendente.
