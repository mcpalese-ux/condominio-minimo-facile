# Protocollo finale su dispositivi fisici
## Condizioni
Usare un telefono di prova o un profilo/origine dedicati con archivio vuoto, MAI l'archivio condominiale reale. Se esiste un archivio, conservarlo e verificare una copia cifrata prima di qualsiasi prova. Non cancellare dati browser, disinstallare l'app esistente o ripristinare fixture sopra dati reali. Registrare SHA, modello, OS, browser/app, data, esito PASS/FAIL/BLOCCATO e screenshot senza dati personali.
PWA: Safari/iPhone e Chrome/Android. Native: solo pacchetti di test autorizzati, su dispositivi dedicati; APK release non firmato e app iOS Simulator non sono installabili direttamente su telefoni fisici. Nessun acquisto reale, firma commerciale o pubblicazione store. Scenario quattro unità su PWA o build test PRO; build commerciale FREE limitata a tre nuove unità.
## Sequenza verificabile
| ID | Operazione | Risultato atteso | iOS | Android |
|---|---|---|---|---|
| F01 | Aprire PWA HTTPS e aggiungerla alla Home | Avvio dall'icona e navigazione corretta | ☐ | ☐ |
| F02 | Creare quattro unità senza millesimi; esercizio 2026, cassa iniziale 100 € | Quattro unità, riparto uguale disponibile | ☐ | ☐ |
| F03 | Piano mensile fisso 10 €, dal 1 gennaio 2026, fino al 1 dicembre; eseguire dopo 1 dicembre | 12 spese, 120 € quote, 30 € a testa, nessuna uscita; cassa 100 € | ☐ | ☐ |
| F04 | Chiudere e riaprire, anche offline | 12 spese, nessun duplicato | ☐ | ☐ |
| F05 | Piano variabile 20 €, confermare 12 fatture | 24 spese, totale 360 €, quote 90 € per unità | ☐ | ☐ |
| F06 | Incassare due versamenti da 60 € per A, due da 45 € per B, 20 € e 25 € per C, zero per D | 6 incassi, 255 €; saldi +30/0/−45/−90 €; cassa 355 € | ☐ | ☐ |
| F07 | Pagare 10 spese fisse e 9 variabili (280 €) | Cassa 75 €, spese non pagate 80 €, saldi invariati | ☐ | ☐ |
| F08 | Verificare dashboard, scadenze, PDF e Excel/CSV | Cassa 75 €, debiti 135 €, crediti 30 €, 80 € fornitori; stessi saldi | ☐ | ☐ |
| F09 | Aprire campi categoria/data, compilare spesa e annullare; provare opzioni incasso e annullare | Campi visibili, nessuna scrittura o modifica | ☐ | ☐ |
| F10 | Visitare 29 schermate, orientamento verticale/orizzontale, ingrandimento testo, VoiceOver/TalkBack | Nessuna perdita di accesso, controlli raggiungibili, focus comprensibile | ☐ | ☐ |
| F11 | Aggiungere PDF e immagine sintetici; aprire, stampare, condividere/cancellare condivisione | Allegati leggibili, annullamento senza modifiche, stampa verificata | ☐ | ☐ |
| F12 | Esportare backup cifrato, conservare file/password separati, provare password errata su archivio test vuoto | Errore senza scrittura | ☐ | ☐ |
| F13 | Ripristinare su secondo dispositivo/profilo dedicato | 4 unità, 24 spese, 6 versamenti, due allegati leggibili; quadratura identica | ☐ | ☐ |
| F14 | Aggiornare PWA dopo backup verificato; riaprire offline e online | Dati e allegati invariati | ☐ | ☐ |
| F15 | Solo build demo/test nativa: licenza test, riavvio app offline, downgrade, controllo archivio e ripristino | Licenza test persistente quando previsto, dati sempre consultabili, backup accessibile | ☐ | ☐ |
| F16 | Build commerciale: verificare FREE, protezione nuova quarta unità e assenza strumenti simulazione | Nessun acquisto, nessun bypass; dati preesistenti preservati | ☐ | ☐ |
Nota F03: usare l'esercizio selezionato e la data reale, non alterare l'orologio del telefono. Se la data non consente 12 scadenze scegliere un anno di prova precedente aperto; per F07 usare una data pagamento appartenente all'esercizio scelto. F15/F16 non eseguibili finché non disponibili build installabili autorizzate; registrare BLOCCATO, non PASS.
## Gate
Tutti i test CI sullo SHA del codice esatto, test fisici completati e revisione indipendente di sicurezza prima di un tag stabile. I test PWA non certificano la build nativa. Nessuna rimozione dell'archivio originario fino a verifica completa del ripristino.

## Estensione pre-commerciale — 3 dicembre 2026
Tutti gli esiti sottostanti sono **DA ESEGUIRE**; F15–F16 e verifiche native sono BLOCCATI fino a pacchetti installabili autorizzati. Per ogni ID registrare piattaforma (PWA/native), modello, OS, SHA/build, data, PASS/FAIL/BLOCCATO/N.A. motivato, evidenza e difetto. Solo archivi sintetici, due dispositivi o profili dedicati, niente acquisti reali.
| ID | Prova | Risultato atteso | iOS | Android |
|---|---|---|---|---|
| F17 | Schermo piccolo, notch/safe area, tastiera e cambio orientamento | Pulsanti raggiungibili, input leggibili, nessuna perdita di draft non dichiarata | ☐ | ☐ |
| F18 | Voce, zoom testo 200%, contrasto, navigazione e focus | Etichette e ordine comprensibili, nessuna azione critica nascosta | ☐ | ☐ |
| F19 | File non valido/oltre limite, nome con HTML, PDF/immagine corrotti | Errore leggibile, nessuna esecuzione inattesa o alterazione archivio | ☐ | ☐ |
| F20 | Backup alterato, allegato con ID in conflitto, interruzione ripristino su fixture | Rifiuto e nessuna sovrascrittura silenziosa; eventuale recovery verificata | ☐ | ☐ |
| F21 | Spazio ridotto, processo terminato, riavvio telefono, riapertura archivio | Nessun salvataggio dichiarato riuscito se non scritto; recovery e allegati verificati | ☐ | ☐ |
| F22 | Riparto 100,01 EUR su 3 unità, pagamento, chiusura esercizio | Somma quote esattamente 100,01 EUR; cassa e saldi coerenti; blocchi esercizio rispettati | ☐ | ☐ |
| F23 | Esporta PDF/XLSX/CSV/ICS e apri con app reali; stampa/annulla condivisione | Importi coerenti, file leggibili, scelta manuale destinatario; niente invii automatici | ☐ | ☐ |
| F24 | Offline iniziale/riavvio dopo setup; osserva traffico release e permessi | Gestione disponibile offline, nessun invio gestionale inatteso; licenza/servizi esterni secondo policy | ☐ | ☐ |
| F25 | Solo dopo futura autorizzazione sandbox: acquisto test, pending, restore, revoca, reboot, reinstallazione su profilo test | Entitlement verificato, nessun doppio addebito, no sblocco da backup; dati sempre leggibili | ☐ | ☐ |
| F26 | Installazione/aggiornamento firma di test, onboarding, schede store, privacy/supporto | Versioni e identità coerenti, monoutente evidente, dati preservati, link reali; niente store pubblico | ☐ | ☐ |

### Note di quadratura
F06 saldi +30/0/−45/−90 sono posizioni a credito positivo e debito negativo come presentazione; il modello interno accountingFor usa segno opposto (debito positivo). F08: crediti 30, debiti 135, cassa 75, non pagato 80; conservare evidenze senza nominativi reali. F25 oggi BLOCCATO: nessun acquisto commerciale abilitato e Android PRO non attivabile. Il test di licenza simulata non sostituisce F25.

### Verbale da compilare per ogni dispositivo
Modello / OS / app-PWA / versione e build / SHA / data / tester / ID prova / esito / evidenza / difetto e severità / eventuale retest. Registrare N.A. solo con motivo; nessuna promozione a stabile con gate bloccanti. Firma commerciale e verifiche store richiedono approvazione separata.

## Preparazione operativa del collaudo fisico — 4 dicembre 2026
Ramo `ci/ios-runtime-consolidation`; baseline codice `df886ba3c1bce4d6620550c17c0598bf0c6a18bb`. CI 47313362834 PASS, non ripetere i test automatizzati già conclusi. Tutte le prove fisiche F01–F26 sono non eseguite. Aggiungere F27: su build nativa di test con PRO sintetico, creare 10 unità, tentare l'undicesima, verificare archivio invariato; downgrade FREE, contabilità e allegati accessibili, backup e ripristino consentiti, nuova unità oltre FREE bloccata. PASS solo con evidenza sul dispositivo.

### Pacchetti disponibili (solo prove preliminari, SHA precedente e739ecf)
- [Android Debug](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47279448652/artifacts/15815355472): APK di debug, verificarne firma, SHA e installabilità prima di installare su telefono dedicato; non contiene la successiva correzione policy PRO.
- [iOS Simulator](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47279448652/artifacts/15814174256): non installabile su iPhone.
- [iOS device unsigned](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47279448507/artifacts/15815220816) e [Android commercial unsigned](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47279448507/artifacts/15813809779): non installabili direttamente; non firmare o distribuire in questa fase. Artefatti precedenti non scaduti al controllo, scadenza dichiarata 4 marzo 2027.

### Sequenza senza spese autorizzate
1. Registrare modello/OS, spazio disponibile, SHA, tipo pacchetto e hash effettivo. Usare un archivio sintetico dedicato. Per PWA provare su ambiente locale HTTPS isolato già disponibile, senza pubblicare e senza usare l'origine dell'archivio reale; la preview main non valida il ramo. Se ambiente non disponibile registrare BLOCCATO.
2. Android: APK Debug precedente utilizzabile soltanto per ricognizione su dispositivo di test se firma/installabilità verificate; collaudo conclusivo richiede build Debug dello SHA corretto e approvazione del relativo build. Non reinstallare sopra archivio reale.
3. iOS: occorrono Mac con Xcode, iPhone, Developer Mode e firma di sviluppo autorizzata. Valutare Personal Team gratuito se compatibile con capacità del progetto e limiti di provisioning; non acquistare membership. Se non disponibile, F15/F16/F26/F27 native BLOCCATE. App unsigned/simulator non sostituiscono il test.
4. F25 store sandbox rimane BLOCCATO: nessun account/servizio/acquisto attivato. Eseguire prima prove contabili, offline, file, backup, accessibilità e downgrade sintetico. Conservare password separata, verificare ripristino su secondo ambiente dedicato; non cancellare l'originale.

**Verbale pronto da compilare:** ID F01–F27 | piattaforma/OS | SHA/build | esito PASS/FAIL/BLOCCATO/N.A. | evidenza | note. Nessun risultato fisico dichiarato.

## Pacchetti Debug corretti e avvio collaudo fisico — 4 dicembre 2026
Baseline: codice `c39ba5041c924c01662b0e253064be45fecd3ae6`, lock npm SHA256 `94761cdd7a1b22e23437f11e89d68b2b8732ab12cbc6b0e2ac7dec57bb9b2add`, tar 8.0.2 / Pillow 13.0.0. Audit nativo 47366399456: 71 query OSV, zero match. I riferimenti ai pacchetti preliminari delle sezioni precedenti sono superati per il collaudo della baseline corrente.
- [Android Debug corretto](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47365173972/artifacts/15857155484), APK `app-debug.apk`, SHA256 `2530e3651c8cfb94eca5f5436448e6d163e229b36fb0732f34b2e59877e6207d`, firma Debug v2 verificata in CI. Estrarre ZIP, verificare hash, installare solo su dispositivo/profilo dedicato e senza disinstallare l'archivio reale. Se firma differente da app già installata, fermarsi: non forzare sostituzione o cancellazione dati. Consentire installazione dalla sorgente usata solo per il collaudo e revocare permesso dopo. Nessun APK commerciale.
- [iOS Debug device unsigned corretto](https://github.com/mcpalese-ux/condominio-minimo-facile/actions/runs/47365173972/artifacts/15856202635), archivio interno `cmf-ios-device-debug-unsigned.zip`, SHA256 `4e954b34a9927adfdb4a4fb1a6d7c431601b0f8d6b9869980f5c6e9009429145`. Non è un IPA installabile. Per prova fisica generare progetto Xcode dal medesimo SHA con lock verificato e firma sviluppo compatibile su Mac/iPhone dedicato. Usare Personal Team gratuito se supportato, nessuna membership o servizio da acquistare. Firma e capability Keychain effettive da verificare; in assenza di ambiente registrare BLOCCATO.
- Sequenza prioritaria F01–F27: preparazione e verifica ambiente isolato, prove contabili F02–F08/F22, documenti F11/F19/F23, backup F12–F14/F20–F21, offline e accessibilità F17–F18/F24, licenza sintetica F15/F27 con tre/dieci unità e downgrade. F16 (build commerciale esatta) e F25 (store sandbox autorizzata) restano bloccate. Non alterare archivio reale, non effettuare acquisti, non pubblicare. Registrare modello/OS/SHA/esito/evidenza di ciascuna prova; nessun PASS fisico registrato oggi. Gate vendita NO-GO.

## Avvio operativo definitivo
Seguire [AVVIO-COLLAUDO-FISICO.md](AVVIO-COLLAUDO-FISICO.md) per installazione e firma gratuite, hash e baseline. F01–F27 restano non eseguiti fisicamente; nessuna modifica al protocollo o ai dati.
