# Revisione finale pre-commercializzazione — 3 dicembre 2026

**Verdetto: RC con CI superata; NO-GO per vendita e pubblicazione.** Revisione tecnica documentale e statica assistita, non penetration test indipendente, non certificazione GDPR e non test fisico. Base Git: 751a96ba52be1bc0feb408c9b23813f63fe687d2. Nessuna modifica runtime, attivazione acquisti, spesa o pubblicazione store.

## Perimetro e decisioni confermate
Un unico gestore, un archivio locale, nessuna sincronizzazione o account per condomini, nessun modulo multiutente. FREE fino a 3 appartamenti; PRO fino a 10, prezzo obiettivo 29,99 EUR una tantum. Dati contabili, documenti e backup invariati. Nessun servizio cloud gestionale obbligatorio; eventuale infrastruttura di validazione licenze Android è separata dai dati contabili e richiede decisione/approvazione. Natura monoutente esplicita nella futura scheda, FAQ e onboarding; testi predisposti, UI non modificata.

## Evidenze
- [iOS 47155230010](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47155230010), commit 2c43af0: debug, runtime e commerciale PASS. 20 + 21 controlli sintetici, Keychain alterazione/persistenza, downgrade, backup. Commerciale iphoneos unsigned: [artefatto 15751474866](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47155230010/artifacts/15751474866); non installabile senza firma.
- Android su 5b549c5: [debug](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47130377625), [runtime](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47130377509), [commerciale](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47130377516): job Android PASS, workflow aggregati falliti per iOS; non confondere con PASS complessivo. Le successive modifiche iOS sono CI/documentazione.
- [Regressione](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47187457452) e [Release 1.1](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47187457157) su 751a96b PASS; 419 test browser secondo evidenze precedenti (212 Chromium + 207 WebKit). Non equiparare test browser mobile a telefoni reali.

## Revisione per area
| Area | Riscontro | Stato/gate |
|---|---|---|
| Sicurezza web/native | CSP hash script, default-src none, connect-src self; Capacitor cleartext/mixed content/debug disabilitati; nessun endpoint gestionale rilevato nell'HTML. Controlli statici non dimostrano assenza vulnerabilità. | CI PASS; audit indipendente, dipendenze/lockfile/SBOM, input XSS/file import e traffico release da verificare. |
| Privacy | LocalStorage/IndexedDB non cifrati dall'app a riposo; backup completo AES-256-GCM/PBKDF2-SHA-256; PDF/CSV/JSON ordinari non cifrati. Condivisione manuale WhatsApp/Drive/iCloud può esporre dati a terzi. | Avviso, protezione dispositivo, verifica backup OS e privacy effettiva; informativa e titolare ancora da completare. |
| Stabilità | 419 test browser e smoke nativi; build commerciali unsigned. | Test fisici, memoria/spazio esaurito, sospensione/kill, aggiornamento senza perdita, accessibilità. |
| Licenze | FREE/PRO test sintetici, licenza non inclusa nel backup, downgrade conserva dati. StoreKit 2 commerciale legge solo transazioni production verificate e ripristino; nessun nuovo acquisto. Android commercial-policy.mjs accetta PRO solo su iOS; chiave RSA fidata vuota, trasporto/validator produzione assenti. | BLOCCANTE: acquisti, ripristino, pending/revoche, account store, protezione e prova sandbox autorizzata; Android PRO non vendibile. |
| Contabilità | Importi in centesimi, riparti/saldi e cassa separati, controllo transizioni esercizio chiuso e conflitti archivio. | CI PASS; quadratura manuale F02-F08, arrotondamenti e chiusure fisiche. Nessuna certificazione legale. |
| Backup | WebCrypto AES-GCM, salt/IV casuali, rifiuto password/alterazioni; merge documenti con confronto contenuto; LocalStorage e IndexedDB distinti (ripristino non atomicamente unico). | Verificare recovery, conflitti, spazio scarso, interruzione e passaggio piattaforma, senza dati reali. |
| UI | Demo, navigazione e test WebKit/Chromium; stampa/apertura/condivisione native predisposte. | Test VoiceOver/TalkBack, tastiera, safe area, orientamento, PDF/Excel, stampa reale, screenshot. |
| Documentazione | Privacy e condizioni dichiaratamente bozze; store-metadata preliminare; repo pubblico e license=null da API. Versioni 1.0.0 native, 1.1 RC docs e cache v1.2 RC divergenti. | Definire versione marketing/build, titolarità/licenza codice e marchio, supporto e URL; valutare visibilità repo senza cambiarla ora. |

## Gate di rilascio, in ordine
1. Collaudo fisico PWA con dati sintetici immediatamente eseguibile; poi native Debug e Release firmate di test, solo autorizzate. Scheda COLLAUDO-DISPOSITIVI.md.
2. Decisione e completamento commerciale separato: soluzione verificata Android (licenza soltanto, nessun dato contabile), acquisti StoreKit/Play Billing, idempotenza/ripristino/acknowledgment/revoche e test sandbox, valutazione costo ricorrente e compatibilità con 29,99 una tantum. Nessun pagamento o attivazione ora. Non introdurre account gestionale né storage centralizzato.
3. Revisione sicurezza indipendente, analisi dipendenze e firma, prove offline (gestione sempre accessibile, licenza secondo policy), privacy/condizioni e identità titolare; non promettere cifratura a riposo, offline perpetuo PRO o zero trattamento di terzi.
4. Approvare versione, documentazione, assistenza, asset, dati store, prezzi e dichiarazioni ufficiali, firma e distribuzione (spese solo autorizzate). Non usare GitHub Pages come hosting commerciale senza valutare termini.
5. Nuovo gate su esatto binario da distribuire dopo eventuali correzioni, con evidenze e approvazione esplicita. Nessun tag stabile, invio o pubblicazione ora.

## Deliverable
- SCHEDE-STORE-IT.md: testi editoriali, prezzo obiettivo, condizioni di utilizzo dei testi.
- COLLAUDO-DISPOSITIVI.md: protocollo F01–F26 ed esiti da registrare.
- CHECKLIST-COLLAUDO.md: riepilogo gate e rimandi.
