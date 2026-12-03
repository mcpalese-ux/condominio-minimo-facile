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
