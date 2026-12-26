# analisi-video — «Allenatore video»

**Dal 25/12/2026 e' l'app intera**: Oggi (sedute A/B/C), Obiettivi (percorsi), Corpo (muscoli, flessibilità, giunture), Esercizi. `programma.js` = regole delle sedute, `oggi.js` = pagine, `test.js` = esecuzione, `strumenti/verifica-programma.cjs` = controlli. `mobilita.js` e `mobilita-pagina.js` = flessibilità e mobilità articolare (`strumenti/verifica-mobilita.cjs`). `scheletro.js` e `misuratore.js` = motore degli angoli (`docs/MOTORE.md`, banco in `strumenti/banco/`). Vedi `docs/ARCHITETTURA.md` sezioni 36-38.

Guarda un video o la fotocamera, disegna lo scheletro, conta le ripetizioni, misura gli angoli, corregge (anche a voce, dal vivo).
21 famiglie, 208 varianti: corpo libero, calistenia, mobilita', yoga, Anukalana, tai chi, animal flow. Nessuna compilazione: script semplici.

| File | Cosa fa |
|---|---|
| `esercizi.js` | Catalogo: famiglie, varianti, segnale che conta, soglie, inquadratura, controlli, profili di stile. **Si modifica qui.** |
| `motore.js` | Da 33 punti del corpo a: ripetizioni, tenute (`POSE`), qualita' del flusso (`flusso`, `FLUSSO`), controlli (`CONTROLLI`), correzioni dal vivo (`istante`, `giudica`, `giudicaFlusso`, `VOCE`), divisione in serie (`tratti`), riconoscimento (`riconosci`). |
| `app.js`, `index.html` | Pagina: video, fotocamera con voce, risultati, storico (`db`, collezioni `serie` e `helio`, copia in localStorage). |
| `segui.js` | L'omino come maestro: dalle pose 3D di `../test-iniziale/pose.js` ricava 23 angoli per istante e li confronta col corpo letto dalla fotocamera. Colore per ogni parte (scarto sotto 1 = verde), frase da dire, ripetizioni, tenute, angoli di flessibilita'. Non usa video d'esempio. |
| `test.js` | Test e profilo: misura rapida (12 prove, 5 qualita'), percorsi a gradini, anteprima dell'omino, scheda, prova dal vivo, esito. Prove, scale e omino vengono da `../test-iniziale` (copiati in `omino/`). Risultati nella collezione `tentativi`; le prove con lo stesso esercizio e unita' vanno anche in `serie`. |
| `muscoli.js` | 22 gruppi muscolari (con i nomi dell'atlante) e quanto lavora ognuno in ogni esercizio, da 0 a 1. Pesi assegnati a mano. |
| `condizione.js` | Da serie, sforzo e giorni Helio a: serie equivalenti in 7 giorni, recupero, andamento della forza, sessioni con battito e kcal. Regole in testa al file. |
| `helio.js` | Legge i CSV dell'export Zepp (HEARTRATE_AUTO, SLEEP, SPORT, ACTIVITY) o i giorni `helio/AAAA-MM-GG.json` di audio-to-text. |
| `corpo.js` | Corpo 3D colorato. Carica da `corpo/` (non nel repository): copiarci `three.min.js`, `atlante-dati.js`, `rig.js`, `disegno.js` da `../corpo-umano/`. |
| `modelli.js` | Generato: impronte degli esempi per riconoscere l'esercizio. |
| `riferimenti.js` | Generato: fascia normale degli angoli per ogni posizione di yoga, ricavata dalle foto. |
| `esempi.json` | Generato: scheletro animato d'esempio per esercizio. |
| `modello/` | MediaPipe Pose (Apache 2.0), non nel repository: `strumenti/prepara-modello.sh`. |

## Strumenti
- `assembla.sh DESTINAZIONE [privati]` mette insieme la pagina completa. Senza `privati` usa solo dati liberi (sito pubblico); con `privati` serve per la pagina privata. `modello/` va aggiunto con `prepara-modello.sh`. Dal repository la pagina non si apre direttamente: mancano `corpo/`, `omino/` e `modello/`.
- `leggi.py USCITA FILE...` legge video o foto; poi `guarda.cjs USCITA/nome.json [esercizio]` stampa l'analisi.
- `studia/scarica.py CARTELLA` riprende i filmati di studio da `studia/elenco.txt`; sigle: N `nr2003ms/exercise-videos`, T `Taha-Saleem-43/Excercise-DB`, C `namnq/workout-free-videos`, S `shreyanshsatvik/personal_trainer-using-mediapipe`, F `yuhonas/free-exercise-db`, Y `Manoj-2702/Yoga_Poses-Dataset`, Z `yoga107` in `Vishnu-patil26/ai-yoga-posture-companion`.
  Il nome dei file letti e' `esercizio~SIGLA~nome.json`; le foto Y e Z sono `yoga-<Asana>~Y~nome.jpg`.
- `addestra.cjs`, `riferimenti.cjs`, `esempi.cjs` rigenerano i dati; `verifica.cjs [CARTELLA_POSE]` controlla tutto; `verita.json` contiene le ripetizioni contate a occhio.

## Licenze
C (CC0), F (Unlicense), S (Apache 2.0), Y (MIT): dati derivati nel repository. T: solo uso personale, vietata la ridistribuzione anche dei derivati. N e Z: senza licenza.
I dati che usano anche T, N, Z stanno in `*-privati.*` (ignorati da git) e servono solo alla pagina privata. **Se uffh diventa pubblica o commerciale, usare soltanto le versioni libere.** T e C sono video generati con IA: buoni per riconoscere la forma, non come modello di tecnica.

## Quanto e' affidabile (24/12/2026)
- Conteggio su 34 serie di persone vere, contate a occhio prima: 29 esatte, 33 entro una ripetizione. Le regole di conteggio sono state ritoccate su queste stesse serie: su video nuovi puo' andare un po' peggio.
- Riconoscimento senza aver visto la stessa raccolta, video veri: famiglia 32/41, variante 18/37, tra le prime tre 30/37 (con 208 varianti).
- Regole di posizione yoga: 290 foto su 322 (varie etichette della raccolta Z sono sbagliate).
- Tai chi, Anukalana, animal flow (tranne la bestia): **nessun video di prova trovato**. Regole da descrizioni e geometria, verificate solo su un corpo simulato. Limiti da tarare con Pietro.
- Angoli: errore tipico 10-20 gradi; il busto dritto risulta inclinato di 10-20 gradi. La curvatura della schiena non si vede (nessun punto tra spalle e anche): niente giudizio su «onda vertebrale».

- Varianti aggiunte il 24/12 (circa 100): regole controllate su un corpo simulato; solo una ventina anche su foto o video. Molte di calistenia e yoga non hanno materiale di prova. Deboli: boxe, crunch-raccolto, crunch-laterale, mob-pinza, trazioni-larghe, scapole-sbarra.
- Condizione muscolare: stima. Serie frazionarie e soglie settimanali da Pelland e altri (Sports Medicine); pesi dei muscoli e dimezzamento della fatica (30 ore) sono scelte nostre, da tarare. `strumenti/verifica-condizione.cjs`: 253 controlli.

- `node strumenti/verifica-segui.cjs /cartella/pose`: 87 controlli su un corpo simulato (4 giri o 22 s per ogni prova, tenute tremanti e con punti persi) e 19 serie vere: 10 esatte, 18 entro una. Guerriero II: riconosciuto in 20 foto su 20. Mai provato su un telefono vero.

## Trappole
- La prova dal vivo del test (`seguiVivo`) non si ferma MAI da sola: richiesta esplicita di Pietro. Se non riconosce qualcosa lo dice e continua; c'e' sempre «Conta comunque» o «Aggiungi 1».
- Una tenuta, una volta partita, si confronta con la posizione della persona stessa, non con l'omino: altrimenti si interrompe per piccoli errori di lettura (succedeva: guerriero 5 s invece di molti di piu').
- Il lettore non trova bene i corpi capovolti: dopo 1,6 s senza nessuno `leggi()` prova l'immagine girata di 180, 90 e 270 gradi e rigira i punti.
- Il motore a regole conta meglio l'omino nelle prove su cui e' stato tarato (29 su 34 esatte): per quelle (`CONTA_REGOLE`) il numero e' suo, colori e consigli sono di `segui.js`.
- Fotocamera (24/12): `facingMode` semplice e' solo una preferenza; `apri()` chiede `exact`, controlla il lato avuto, riprova se occupata, scarta le immagini nere, poi passa agli altri dispositivi. Dal vivo la scena e' a tutto schermo: ogni comando utile va messo sopra (z-index 11), altrimenti non si tocca. Provata con otto guasti simulati, non su un telefono vero.
- Prima di ogni video e ogni 20 fotogrammi va inviato un fotogramma nero: senza, il lettore resta agganciato alla posizione precedente e lo scheletro e' sbagliato.
- I file `.tflite/.data/.binarypb` si pubblicano come `.bin` (vedi `locateFile` in `app.js`).
- La fotocamera non parte dentro l'app di Claude: serve Chrome.
