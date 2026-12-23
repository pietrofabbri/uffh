# Test iniziale (branch `test-iniziale`)

App web che serve a una cosa sola: fare il test iniziale e ricavarne il punto
di partenza per ogni categoria di uffh. Copre i punti 4 e, in parte, 16 di
`docs/ROADMAP.md`. Decisioni e limiti: `docs/ARCHITETTURA.md` sezione 27.

## Come si apre
Pagina statica, nessuna compilazione: basta aprire `index.html` (o
`python3 -m http.server` in questa cartella). La copia pubblicata e' un
artifact privato di claude.ai: li' i risultati si salvano anche nel database
dell'artifact (raccolta `tentativi`). Altrove restano solo nel browser
(`localStorage`, chiave `uffh_test_iniziale_v1`).

## File
| File | Cosa contiene |
|---|---|
| `prove.js` | le 50 prove, le `SCALE` (gradini dal facile al difficile) e i testi delle `GIUNTURE` |
| `pose.js` | le pose dell'omino e i tempi di ogni movimento |
| `corpo-mobile.js` | il modello anatomico: gradi di liberta', limiti, dalla posa alle ossa. Non disegna niente |
| `corpo.js` | GENERATO: la mesh del corpo con pesi e forme delle mani (da MakeHuman, CC0) |
| `moto.js` | dai quadri al movimento continuo: velocita' che attraversa i quadri, partenze e arrivi morbidi, micro-oscillazioni nelle tenute |
| `equilibrio.js` | baricentro e poligono d'appoggio (usato da `verifica.cjs`) |
| `omino.js` | scena, luce e ombre. L'omino visibile e' il modello anatomico; la mesh vestita di `corpo.js` fa solo l'ombra e da riserva se il modello non si scarica |
| `muscoli-omino.js` | mette i muscoli di `../corpo-umano` sull'omino; tabella `LAVORO` dei gruppi attivi per prova (**stima a mano**) |
| `atlante` | collegamento a `../corpo-umano`: i dati (4,7 MB) si scaricano all'apertura |
| `app.js` | percorso, conteggio, voce, scheda, esportazione |
| `catalogo.js` | GENERATO da `lib/models/exercise.dart` |
| `three.min.js` | three.js 0.160.1, licenza MIT (`three.LICENSE.txt`) |
| `strumenti/estrai-catalogo.mjs` | rigenera `catalogo.js` |
| `strumenti/costruisci-corpo.py` | rigenera `corpo.js` dai file di MakeHuman (istruzioni in testa) |
| `strumenti/verifica.cjs` | controlli su pose, limiti articolari, velocita', equilibrio, prove e catalogo (`-v` stampa gli angoli estremi) |

Dopo ogni modifica: `node test-iniziale/strumenti/verifica.cjs`.
Se cambia `exercise.dart`: prima `node test-iniziale/strumenti/estrai-catalogo.mjs`.

## Aggiungere una prova
1. una voce in `prove.js` (per il corpo libero l'`id` e' quello di `exercise.dart`);
2. una voce con lo stesso `id` in `pose.js`: si dice dove stanno bacino, mani e
   piedi, gomiti e ginocchia li calcola `corpo-mobile.js`; poi la prova va messa
   in una scala di `SCALE`;
3. `verifica.cjs`, poi un'occhiata alla pagina.

## Formato dei risultati («Copia i risultati»)
```
{ formato: "uffh-test-iniziale", versione: 2, esportato,
  tentativi: [{ id, prova, quando, valori: [n] oppure [destra, sinistra],
                esito: "bene" | "cosi" | "non", riserva: 0..3 (facoltativa), nota }],
  partenza: { scala: { esercizio, dose } },
  progress_v1: { ...stessa forma di ProgressController.toJson() } }
```
`uffh` non ha ancora una schermata che importi `progress_v1`: e' il passo
successivo.
