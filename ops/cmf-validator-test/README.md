# Installazione Debian — candidato solo test, NON installato

Architettura approvata: Node.js 22, SQLite, Nginx, systemd, Google Identity per Android. Questo pacchetto non apre porte pubbliche, non effettua richieste Google e non accetta token reali. L'app commerciale Android continua a non poter attivare PRO. Non è un ambiente di produzione o una procedura da eseguire senza approvazione.

## File e preparazione offline
- `bash ops/cmf-validator-test/stage-local-test.sh /percorso/nuovo/cmf-test-bundle` crea solo una copia verificabile dei file runtime e template, senza download, servizi, credenziali, installazione o modifiche al checkout. Destinazione nuova fuori dal repository.
- `node ops/cmf-validator-test/generate-fixture.mjs init /percorso/nuovo/cmf-fixture` (facoltativo, solo futuro collaudo autorizzato): genera un issuer RSA, una chiave vault AES e un firmatario identità sintetico distinto. Non copia credenziali in Git. Conservare il firmatario client fuori dal server; non usare token Google veri.
- `node ops/cmf-validator-test/generate-fixture.mjs token /percorso/cmf-fixture NONCE` genera un ID token sintetico di cinque minuti per il nonce ottenuto dal servizio locale. Non salvare i token in log o cronologia.

## Installazione futura, manuale e autorizzata
Prerequisiti: Debian con systemd compatibile con LoadCredential, Node 22.13+ (preferire la stessa versione CI), Nginx già presente e risorse/porte 18766, 18767 libere. Non acquistare o installare servizi adesso. Verificare sistema, privilegi, backup e conflitti su server dedicato; non usare un server di terzi o con dati sanitari senza autorizzazione.

1. Preparare bundle e fixture su macchina di test; verificare SHA256SUMS. Posizionare i file runtime in /opt/cmf-validator-test (proprietà root, non scrivibili dall'utente servizio). Conservare separatamente il firmatario sintetico client. Nessun segreto nella webroot.
2. Copiare esclusivamente vault.key, issuer.pem, fixture.json nella directory /etc/cmf-validator-test/credentials, root:root 0700, file 0600. Il processo li riceve tramite LoadCredential, senza env con segreti. systemd crea StateDirectory privata per SQLite.
3. Copiare il template unità soltanto dopo autorizzazione. Controllare compatibilità con `systemd-analyze verify`. L'unità è statica, non si abilita all'avvio, e richiede un file sentinella /etc/cmf-validator-test/allow-local-test che non viene creato da alcuno script. Crearlo solo per un collaudo esplicitamente autorizzato, quindi avviare manualmente; non usare enable.
4. Facoltativamente predisporre il blocco Nginx loopback 127.0.0.1:18767; verificarlo con nginx -t e verificare conflitti prima di qualsiasi reload autorizzato. Il backend è sempre 127.0.0.1:18766, non configurabile in rete pubblica. Nessun DNS o TLS reale: HTTP loopback esclusivamente su host isolato. Non esportare tramite tunnel, firewall, proxy pubblico o reverse SSH.
5. Il client di prova usa POST JSON /identity/nonce, poi /identity/exchange con idToken sintetico e nonce; ottiene bearer effimero e digest owner. POST /challenge e /redeem usano quel bearer e il protocollo di prova di possesso esistente. /identity/logout revoca la sessione. Nessun endpoint di amministrazione o riconciliazione pubblico. Il metodo interno reconcileBatch resta esplicito, non pianificato.
6. Dopo prova: fermare servizio e rimuovere sentinella e configurazione proxy autorizzata; preservare dati di test se necessari e rimuovere credenziali sintetiche secondo policy. Non toccare altri progetti. Nessuna cancellazione automatica.

## Passaggio reale (bloccato)
Google Identity: configurare client OAuth Android con package e impronta SHA della firma effettiva, e client OAuth Web per audience backend. Integrare Credential Manager in Android con nonce monouso. Usare l'OAuth2Client della libreria ufficiale google-auth-library, con dipendenza/versione bloccata e audit, nel futuro adapter. L'adapter google-identity.mjs usa il contratto verifyIdToken e controlla issuer, audience, scadenza, subject, nonce e presenter autorizzato; non configura né installa la libreria reale. La fixture usa una chiave RSA locale e audience non Google, non può validare token Google autentici. Il subject stabile, non email, è trasformato in digest owner; il digest è dato pseudonimo, non anonimo. Prima dell'attivazione occorrono sessione nativa e logout/cancellazione account, recupero, supporto e policy privacy; l'app NON contiene ancora il flusso Credential Manager reale.

In produzione occorrono inoltre servizio TLS autorizzato, dominio e certificato, Google Play Developer API/OAuth e RTDN, scheduler e retry affidabili, gestione segreti e backup/rotazione chiavi, monitoraggio, protezione replay/rollback, limitazione distribuita, collaudo store e fisico. Non usare il servizio test come production host. Nessun flag runtime può trasformarlo in produzione: richiede un'implementazione e revisione separata. Il costo incrementale del server esistente non è stato verificato.

Riferimenti ufficiali:
- https://developers.google.com/identity/gsi/web/guides/verify-google-id-token
- https://developer.android.com/identity/sign-in/credential-manager-siwg-implementation
- https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html
