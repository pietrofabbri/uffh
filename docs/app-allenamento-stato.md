> **Superato dal 2026-09-12**: il progetto è ripartito da zero come app Flutter nativa (repo GitHub `pietrofabbri/uffh`) — vedi [[ricerca-fondamenta-redesign.md]] per le decisioni e lo stato aggiornato. Questo Artifact claude.ai (`https://claude.ai/code/artifact/ed673074-9d29-40e5-a3a1-c5251454403d`) non viene più aggiornato; il resto del documento è tenuto solo come riferimento storico (schema dati, decisioni UI prese allora).

# Stato tecnico: app di allenamento (artefatto pubblicato, STORICO)

Ultimo aggiornamento: 2026-09-12

## Cos'è

L'app che segue [[piano-allenamento.md]] non è più un file HTML da copiare/incollare: era un **Artifact claude.ai pubblicato**, con salvataggio automatico lato server (capability `db`, più `assets` per eventuali video caricati direttamente).

- **URL pubblicato**: https://claude.ai/code/artifact/ed673074-9d29-40e5-a3a1-c5251454403d
- Si apriva uguale da telefono o Mac: stesso link, stesso stato, sincronizzato in automatico.

## Schema del database (capability `db`, storico)

- `progress/main` — documento singolo: `{ levels: {<nome esercizio>: livello}, updatedAt }`.
- `history` (collection) — un documento per salita di livello: `{ label, level, at }`.
- `sessions_log` (collection) — un documento per seduta completata (A/B/C o `yoga`): `{ sessionKey, at }`.
- `journal` (collection) — diario post-seduta: `{ sessionKey, notes, at }`.
- `feedback` (collection) — feedback sull'app stessa (bug/idee): `{ text, at }`.
- `media/<slug-esercizio>` (documento) — riferimento video/GIF per esercizio.

## Decisioni prese allora (restano valide come principio, anche nella nuova app)

- Niente "omino" animato o rappresentazione schematica del movimento: dopo diversi tentativi non è mai risultata comprensibile. Al suo posto, due righe di testo statiche "Partenza"/"Fine" per gli esercizi a ripetizione, evidenziate a 1Hz durante l'esecuzione reale (mai con animazione a frame).
- Il ritmo Partenza↔Fine è derivato dal testo reale (ripetizioni/durata del passo), non un valore fisso per tipo di esercizio.
- La progressione per esercizio è "si sale soltanto": ogni livello aumenta la stessa qualità già lavorata (mai cambia esercizio), con anteprima del prossimo livello prima di confermare.
