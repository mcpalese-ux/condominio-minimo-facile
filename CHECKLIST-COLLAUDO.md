# Collaudo pre-rilascio – PWA Condominio Minimo Facile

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
