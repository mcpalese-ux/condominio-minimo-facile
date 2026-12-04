# Piano distribuzione commerciale — candidato, non pubblicato negli store

## Architettura e migrazione
Repository GitHub per sorgenti e CI; GitHub Pages soltanto anteprima/test. Le regole GitHub Pages limitano l'hosting di attività commerciali e SaaS. Valutare Cloudflare Pages o altro hosting statico con termini compatibili, due origini distinte: sito e app. Il dominio proposto (non verificato, non acquistato) è condominiominimofacile.it, con app.condominiominimofacile.it. Non inserire CNAME o redirect prima di proprietà e migrazione verificate.
Generare pacchetti statici senza servizi o chiavi:
`node scripts/build-commercial.cjs dist-commercial https://app.example.test/ https://www.example.test/`
Sostituire gli indirizzi riservati con quelli effettivi dopo approvazione. Le cartelle app e site contengono solo asset runtime, senza CI/sorgenti test, e header per Cloudflare Pages. Nessun deploy automatico. Le pagine restano noindex e riportano l'anteprima. Non rimuovere i limiti prima di approvazione legale e collaudo.
Prima del cambio di origine: esportazione completa .cmfbackup sul vecchio URL; verifica file e password; ripristino sul nuovo; controllo importi, documenti, incassi, storico; conservazione del vecchio archivio finché verificato. Non è possibile leggere localStorage/IndexedDB tra origini diverse. Non effettuare redirect automatici sul vecchio indirizzo. Un dominio dedicato deve ospitare solo questo prodotto, senza script di altri progetti.

## Store — preparazione, nessun invio o acquisto
- Apple: Apple Developer Program (99 USD/anno, prezzo locale in iscrizione), App Store Connect, identificativo bundle, certificati/provisioning, build nativa e TestFlight. Progettare integrazioni utili per archiviazione e condivisione locale, accessibilità e offline; evitare semplice wrapper del sito (review 4.2). Verificare regole vigenti, requisiti SDK e privacy, export compliance crittografia, eventuale dichiarazione trader UE. Nessuna firma o app nativa prodotta in questa fase.
- Android: account Play Console (25 USD una tantum), nome pacchetto da approvare, firma Play App Signing, Android App Bundle, eventuale TWA con Bubblewrap e Digital Asset Links sul dominio finale, fingerprint SHA-256 reale solo dopo chiavi definite. Test interni/chiusi, API target e policy correnti; per nuovi account personali soggetti alla regola, 12 tester opt-in per 14 giorni consecutivi prima della richiesta accesso produzione. Nessun assetlinks.json fittizio, nessuna chiave nel repository.
- Schede store IT: titolo Condominio Minimo Facile; sottotitolo proposto Spese e quote, senza complicazioni; descrizione funzionale basata su presentazione.html. Screenshot solo da build effettivamente collaudata, dati dimostrativi. Demo disponibile nell'app. Privacy policy e support URL definitivi, Data Safety / App Privacy, dichiarazioni di trattamento basate su hosting e SDK effettivi; non dichiarare automaticamente nessun dato raccolto senza verifica log e servizi terzi.
- Se si monetizza, definire modello commerciale e obblighi acquisti in-app per beni/servizi digitali applicabili, fiscalità, prezzi e condizioni; nessun pagamento integrato.

## Privacy e condizioni: gate obbligatorio
Bozze non definitive in privacy.html e condizioni.html. Identificare fornitore e titolare (ragione sociale o persona fisica, sede, recapiti), ruoli per dati dei condomini e assistenza, basi giuridiche, categorie di destinatari, durata, diritti, eventuali trasferimenti, contratti con provider e responsabilità. Valutare obblighi del Codice del consumo, commercio elettronico e accessibilità applicabili; nessuna promessa di conformità giuridica. Definire contatto riservato di assistenza, minimizzazione, accesso e conservazione delle richieste. Non accettare archivi o password in canali pubblici. Verificare licenza del codice e titolarità del marchio; repository attualmente pubblico, nessuna modifica visibilità senza approvazione.

## Fonti ufficiali verificate 3 dicembre 2026
- https://developer.apple.com/app-store/review/guidelines/
- https://developer.apple.com/help/account/membership/program-enrollment/
- https://developer.apple.com/app-store/app-privacy-details/
- https://support.google.com/googleplay/android-developer/answer/6112435
- https://support.google.com/googleplay/android-developer/answer/14151465
- https://support.google.com/googleplay/android-developer/answer/10144311
- https://developer.android.com/develop/ui/views/layout/webapps/trusted-web-activities
- https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features
- https://developers.cloudflare.com/pages/configuration/custom-domains/
- https://eur-lex.europa.eu/eli/reg/2016/679/oj

## Gate
CI verde, test dispositivi fisici, audit sicurezza, migrazione verificata, hosting e dominio approvati, identità e privacy/condizioni validate, assistenza attiva, verifica store e autorizzazione esplicita al rilascio. Nessun nuovo modulo gestionale.

## Aggiornamento gate distribuzione — 4 dicembre 2026
Le build unsigned Android/iOS precedenti risultano effettivamente prodotte (run 47279448507), quindi la vecchia frase «nessuna app nativa prodotta» descriveva una fase precedente. Nessuna build firmata o distribuita. SHA artefatti e739ecf848fa95c47165d8ddada1f02c9ae06046, precedente alla correzione FREE/PRO: non promuovere a release. Il ramo tecnico ha CI verde sul codice df886ba; nessuna pubblicazione nuova. GitHub Pages già attivo su main, non modificato. Repo pubblico, licenza non rilevata; definire titolarità e politica accesso prima della commercializzazione, senza cambiare visibilità ora.
- Prima del gate finale: dipendenze risolte/lockfile/SBOM, audit vulnerabilità e licenze terze parti, versione unica, firma e pacchetto esatto; approvazione hosting, identità titolare, supporto e URL (ora null). Non usare i prezzi/account o requisiti store riportati in precedenza come verifica aggiornata: ricontrollare le fonti ufficiali prima dell'iscrizione.
- La build commerciale iOS supporta restore read-only di transazioni production verificate, non acquisto nuovo; Android non può sbloccare PRO. Nessuna console store o servizio attivato. F25 resta bloccato. NO-GO invariato.
