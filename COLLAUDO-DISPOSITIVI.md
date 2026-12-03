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
