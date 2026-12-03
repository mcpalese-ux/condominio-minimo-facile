# Preparazione al rilascio del prodotto – candidato PWA

L'app resta una PWA e non viene dichiarata stabile o pubblicata negli store nativi. La numerazione tecnica esistente del repository (1.1) è mantenuta: il traguardo commerciale 1.0 richiede il collaudo finale.

## Configurazione e compatibilità

- Millesimi non conosciuti: `shares: null`, non zero. Sono ammesse spese in parti uguali quando applicabili, oppure una tabella specifica esplicitamente compilata. I riparti per millesimi generali richiedono tutti i valori positivi e la somma esatta di 1.000.
- L'inserimento successivo di valori effettivi non modifica riparti o quote storiche.
- I verbali in bozza ammettono valori sconosciuti con conteggi espliciti; per finalizzare occorrono valori effettivi riferiti alla data dell'assemblea.
- Backup contabile versione 20; lettura versioni precedenti conservata. Le versioni precedenti dell'app potrebbero non leggere backup con millesimi sconosciuti. Chiave locale, versione archivio e IndexedDB invariati. Nessun downgrade senza backup compatibile.
- Il backup completo cifrato conserva dati e allegati. La password non è recuperabile; nessuna sincronizzazione cloud automatica. Prima del cambio di telefono, verificare file e password e ripristinare sul nuovo dispositivo, senza cancellare quello precedente.

## Gate prima del rilascio stabile

1. Regressione contabile e browser Chromium/WebKit mobile sul commit esatto.
2. Installazione PWA su iPhone e Android fisici: apertura, modalità offline, aggiornamento senza perdita dati.
3. Trasferimento cifrato tra dispositivi reali, controllo allegati, WhatsApp manuale e stampa PDF.
4. Test di leggibilità, accessibilità e prestazioni su telefoni di fascia bassa; controllo dei limiti di memoria e spazio locale.
5. Revisione indipendente della sicurezza e approvazione esplicita del tag di rilascio.

Test sintetico automatizzato: dieci appartamenti, 120 spese, 100 incassi, calcolo saldi e morosità; non equivale a benchmark su dispositivi fisici.

## Stato UX Slim (3 dicembre 2026)
Riferimento: `CHECKLIST-COLLAUDO.md`. Regressione e Chromium mobile superati su d4ee801; WebKit non superato (categoria nuova spesa), workflow nativi ancora in coda. La correzione successiva richiede verifica sul nuovo SHA. Nessun tag stabile, nessuna pubblicazione store. I risultati simulati non certificano dispositivi fisici.

## Aggiornamento 9a87456
Android debug e commerciale Release non firmato compilati; ispezione marker commerciale superata. Chromium 211 PASS; WebKit fallisce ancora sulla categoria. Correzione successiva da verificare. Protocollo fisico: [COLLAUDO-DISPOSITIVI.md](COLLAUDO-DISPOSITIVI.md). Nessun gate fisico o iOS dichiarato superato.

## Consolidamento 3 dicembre 2026
Superati 419 controlli browser sul codice 1c16a41, riconfermati su c035664 (solo checklist modificata). Android Debug, Release unsigned e runtime/Keystore di test superati sul codice 1c16a41. iOS storico 26b0440: compilazione simulatore e runtime superati; iOS aggiornato: tre job ancora in coda, non certificati. Consultare l'ultima sezione di CHECKLIST-COLLAUDO.md per i riferimenti puntuali. Non promuovere a stabile prima dei gate residui; nessuna attivazione acquisti o pubblicazione.

## Evidenze CI – 3 dicembre 2026, ore 13:02 CET
- [iOS Debug 1c16a41](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47077519962/job/144152513079) e [iOS commerciale de2cc4c](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47093071192/job/144206821115): CANCELLED, nessuno step eseguito; endpoint log restituisce 404 BlobNotFound. Workflow complessivi failure, senza difetto applicativo comprovato. Il target iphoneos e l'ispezione iOS restano non validati.
- [iOS runtime/Keychain](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47077519576/job/144152511287): ancora QUEUED.
- [Android commerciale de2cc4c](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47093071192/job/144206821422): PASS, compilazione unsigned e ispezione marker. [Regressione](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47093100502) e [Release verification](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47093100280) su 1b81cdd: PASS.
- Nessuna modifica applicativa, nessun rilancio duplicato, nessuna promozione a stabile. Monitoraggio mantenuto; causa specifica dell'annullamento non accertata. Nessun costo aggiuntivo o pubblicazione store.

## Evidenze fallback iOS – 3 dicembre 2026, ore 13:35 CET
- [Workflow iOS-only macos-15 / Xcode 26.3, run 47104553242](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47104553242), SHA 3cd8e6a: conclusione failure; tutti e tre i job CANCELLED senza runner assegnato né step eseguiti: [Debug](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47104553242/job/144246767672), [runtime/Keychain](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47104553242/job/144246767764), [commerciale](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47104553242/job/144246767158). Log di ciascun job non disponibili (404 BlobNotFound). Anche il precedente runtime macos-26 144152511287 risulta CANCELLED. Nessuna evidenza di incompatibilità Xcode o difetto applicativo; causa specifica dell'annullamento non accertata.
- [Regressione](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47104607157) e [Release 1.1 verification](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47104607128) su b60cdd8: PASS. Android già validato, nessuna duplicazione dei job Android nel fallback.
- Gate iOS aggiornati, Keychain/alterazione licenza/persistenza/downgrade e Release iphoneos unsigned ancora non validati. Nessun rilancio duplicato, nessuna modifica applicativa, nessuna promozione a stabile. Dati e backup invariati; nessun acquisto o pubblicazione. Blocco infrastrutturale non dimostrato definitivo; monitoraggio mantenuto.

## Evidenza Intel e correzione generatore iOS – 3 dicembre 2026, 15:45 CET
- [Debug Intel 144330308157](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47128192676/job/144330308157): runner assegnato, Xcode 26.3 verificato, npm test 17/17 PASS. Fallimento effettivo in npm run ios: add-privacy-resource.rb, Default App scheme missing. Runtime e commerciale SKIPPED per dipendenze; nessuna compilazione Swift completata.
- Correzione mirata `5b549c52a393cefbe319ad27e2938c0077939c57`: crea schema App condiviso dal target effettivo solo se assente, prima della copia StoreKit locale; conserva schema esistente e separazione commerciale. `fa92cba862906e22a82f8b061709485433df0d67`: trigger del fallback esistente anche per modifiche al generatore. [Nuovo fallback 47130396095](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47130396095): queued, esito pendente. I workflow nativi preesistenti sono scattati automaticamente per il path native/**, senza rilanci manuali Android.
- Regressione e Release verification su 27f25a9 PASS; verifiche post-correzione ancora da confermare. Nessuna promozione a stabile, nessun acquisto, nessuna pubblicazione store; dati e backup invariati.

## Evidenza firma simulatore – 3 dicembre 2026, 17:08 CET
- [Workflow 47144124348](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47144124348), SHA 5c9b373: Debug PASS; [runtime 144390291549](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47144124348/job/144390291549) BUILD SUCCEEDED e firma ad hoc riuscita, ma entitlements estratti vuoti ({}) e assertion fallita prima del boot. Commerciale SKIPPED. Nessun nuovo OSStatus: Keychain non rieseguito. [Artefatto diagnostico](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47144124348/artifacts/15746366055).
- Commit `512d0228f0d6a8491e9350b89966f2afc3fb92fe`: applicazione esplicita degli entitlements locali tramite codesign dopo build, verifica firma e contenuto mantenute; solo app sintetica Debug simulatore. [Workflow 47147094202](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47147094202) queued. Nessun fallback insicuro, nessuna modifica applicativa, nessun job Android richiesto. Regressione e Release 1.1 su 9f0502d PASS; esiti post-correzione da confermare. RC non stabile, dati e backup invariati, nessun acquisto o pubblicazione store.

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
