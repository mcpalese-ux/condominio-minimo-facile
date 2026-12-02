# Versione 1.1 — Release candidate 1

Stato: **candidata al rilascio**, non dichiarata stabile prima del completamento dei controlli.

## Collaudo
- Suite Node: regressione contabile, backup e crittografia.
- Suite browser (solo strumenti di test): Chromium mobile e WebKit mobile, archivio locale sintetico, DEMO, PDF, XLSX, IndexedDB, cifratura, ripristino, PWA offline (Chromium).
- Nessuna dipendenza aggiunta al runtime. Installazione Playwright esclusivamente nell'ambiente CI.
- Controlli residui: dispositivi fisici iOS/Android, apertura Excel/Numbers, stampa reale, limiti di memoria, accessibilità e revisione indipendente di sicurezza.

## Migrazione
Conservati chiave localStorage, schema contabile e nome IndexedDB. Prima dell'aggiornamento esportare un backup completo e verificare la password. Non cancellare i dati del browser.

## Limiti
Protezione del file esportato, non cifratura a riposo del database. Ripristino su due archivi non atomico, allegati esistenti conservati. Il blocco contabile non è conservazione digitale certificata. La PWA non è un sostituto della verifica giuridica delle assemblee.

## Gate di rilascio
Verificare il risultato del workflow Release 1.1 verification sul commit esatto, test manuali su dispositivi fisici, poi approvare il tag stabile. Non pubblicare un tag stabile con controlli in sospeso.
