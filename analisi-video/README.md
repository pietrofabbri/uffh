# analisi-video — «Allenatore video»

Guarda un video o la fotocamera, disegna lo scheletro, conta le ripetizioni, misura gli angoli, corregge (anche a voce, dal vivo).
19 famiglie, 107 varianti: corpo libero, yoga, Anukalana, tai chi, animal flow. Nessuna compilazione: script semplici.

| File | Cosa fa |
|---|---|
| `esercizi.js` | Catalogo: famiglie, varianti, segnale che conta, soglie, inquadratura, controlli, profili di stile. **Si modifica qui.** |
| `motore.js` | Da 33 punti del corpo a: ripetizioni, tenute (`POSE`), qualita' del flusso (`flusso`, `FLUSSO`), controlli (`CONTROLLI`), correzioni dal vivo (`istante`, `giudica`, `giudicaFlusso`, `VOCE`), divisione in serie (`tratti`), riconoscimento (`riconosci`). |
| `app.js`, `index.html` | Pagina: video, fotocamera con voce, risultati, storico (`db`, collezione `serie`, copia in localStorage). |
| `modelli.js` | Generato: impronte degli esempi per riconoscere l'esercizio. |
| `riferimenti.js` | Generato: fascia normale degli angoli per ogni posizione di yoga, ricavata dalle foto. |
| `esempi.json` | Generato: scheletro animato d'esempio per esercizio. |
| `modello/` | MediaPipe Pose (Apache 2.0), non nel repository: `strumenti/prepara-modello.sh`. |

## Strumenti
- `leggi.py USCITA FILE...` legge video o foto; poi `guarda.cjs USCITA/nome.json [esercizio]` stampa l'analisi.
- `studia/scarica.py CARTELLA` riprende i filmati di studio da `studia/elenco.txt`; sigle: N `nr2003ms/exercise-videos`, T `Taha-Saleem-43/Excercise-DB`, C `namnq/workout-free-videos`, S `shreyanshsatvik/personal_trainer-using-mediapipe`, F `yuhonas/free-exercise-db`, Y `Manoj-2702/Yoga_Poses-Dataset`, Z `yoga107` in `Vishnu-patil26/ai-yoga-posture-companion`.
  Il nome dei file letti e' `esercizio~SIGLA~nome.json`; le foto Y e Z sono `yoga-<Asana>~Y~nome.jpg`.
- `addestra.cjs`, `riferimenti.cjs`, `esempi.cjs` rigenerano i dati; `verifica.cjs [CARTELLA_POSE]` controlla tutto; `verita.json` contiene le ripetizioni contate a occhio.

## Licenze
C (CC0), F (Unlicense), S (Apache 2.0), Y (MIT): dati derivati nel repository. T: solo uso personale, vietata la ridistribuzione anche dei derivati. N e Z: senza licenza.
I dati che usano anche T, N, Z stanno in `*-privati.*` (ignorati da git) e servono solo alla pagina privata. **Se uffh diventa pubblica o commerciale, usare soltanto le versioni libere.** T e C sono video generati con IA: buoni per riconoscere la forma, non come modello di tecnica.

## Quanto e' affidabile (24/12/2026)
- Conteggio su 34 serie di persone vere, contate a occhio prima: 29 esatte, 33 entro una ripetizione. Le regole di conteggio sono state ritoccate su queste stesse serie: su video nuovi puo' andare un po' peggio.
- Riconoscimento senza aver visto la stessa raccolta, video veri: famiglia 32/41, variante 21/37, tra le prime tre 30/37.
- Regole di posizione yoga: 290 foto su 322 (varie etichette della raccolta Z sono sbagliate).
- Tai chi, Anukalana, animal flow (tranne la bestia): **nessun video di prova trovato**. Regole da descrizioni e geometria, verificate solo su un corpo simulato. Limiti da tarare con Pietro.
- Angoli: errore tipico 10-20 gradi; il busto dritto risulta inclinato di 10-20 gradi. La curvatura della schiena non si vede (nessun punto tra spalle e anche): niente giudizio su «onda vertebrale».

## Trappole
- Prima di ogni video e ogni 20 fotogrammi va inviato un fotogramma nero: senza, il lettore resta agganciato alla posizione precedente e lo scheletro e' sbagliato.
- I file `.tflite/.data/.binarypb` si pubblicano come `.bin` (vedi `locateFile` in `app.js`).
- La fotocamera non parte dentro l'app di Claude: serve Chrome.
