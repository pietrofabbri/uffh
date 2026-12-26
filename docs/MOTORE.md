# Il motore di valutazione di movimenti e postura

Dal 25/12/2026 il progetto va avanti su due filoni (richiesta di Pietro): **l'app** (sedute, obiettivi, corpo: `ARCHITETTURA.md` sezioni 32-38) e **il motore** che guarda il corpo e lo valuta (questo documento). Il motore non conosce le pagine: file separati, provabili con node.

## Com'è fatto
| Strato | File (`analisi-video/`) | Che cosa fa |
|---|---|---|
| Lettore | `modello/` (MediaPipe Pose) | 33 punti per immagine. Tre taglie: leggero, medio (dal vivo), pesante (ricontrollo) |
| Modello del corpo | `scheletro.js` | Busto rigido, anche e spalle a 3 gradi di libertà, ginocchia e gomiti a cerniera, ossa di lunghezza fissa, limiti umani. 23 parametri, minimi quadrati, circa 1 ms per lettura |
| Misuratore | `misuratore.js` | Un angolo dal vivo, il massimo tenuto, il ricontrollo, l'oscillazione in equilibrio |
| Guida | `segui.js` | L'omino come maestro: colori, consigli, conteggio (usa ancora i punti del lettore) |
| Regole per esercizio | `motore.js`, `esercizi.js` | Conteggio e controlli degli esercizi (usa ancora i punti del lettore) |

## Che cosa si è scoperto con il banco di prova
Il banco (`strumenti/banco/`) disegna quattro persone 3D in pose con angoli noti e le fa leggere al motore.
- I punti **nell'immagine** sono quasi sempre giusti (2-4% dell'altezza). La **profondità** no: è lì che nasce l'errore.
- La ripresa perpendicolare al movimento conta più di tutto: dal lato sbagliato gli errori superano anche 40 gradi.
- Correggere solo le lunghezze delle ossa non basta: serve sapere che movimento è (`PIANI` in `scheletro.js`).
- A volte il lettore confonde le gambe con aria sicura: il costo del modello non lo rivela, il disaccordo tra due lettori sì.
- La taratura con le proporzioni della persona (`tara`) cambia poco: non è nell'app.

## Risultati
88 immagini ferme con la ripresa giusta (79 leggibili), quattro persone, undici posizioni, errore in gradi:
| Metodo | Media | Mediana | Oltre 20° |
|---|---|---|---|
| Com'era (lettore medio) | 15,5 | 9,5 | 19 |
| Medio + modello del corpo | 13,1 | 8,4 | 13 |
| Pesante + modello del corpo | 13,9 | 5,9 | 12 |
| Solo quando i due concordano entro 12° (57 su 88) | 6,0 | 4,8 | 0 |

Quasi tutto il guadagno viene dallo scartare le misure dubbie, non dal modello da solo.

120 sequenze, solo lettore medio: mediana da 12,3 a 9,2, ma la media non migliora (19,1 e 20,2) e restano 28 errori oltre 20° (prima 31). Dal vivo il massimo è quindi provvisorio: per questo si ricontrolla.
Prova completa nell'app con un video 3D: gamba a 72°, misurati 82°.

**Limiti**: persone 3D, non vere, e solo quattro; la soglia dei 12° è stata scelta sugli stessi dati su cui è misurata; il ricontrollo non è stato provato sulle sequenze; nessun confronto con un goniometro su Pietro.

## Regole del misuratore
- Una lettura entra se la persona è girata bene, le parti che servono si vedono e il modello spiega i punti (`REGOLE` in `misuratore.js`).
- Il massimo vale se tenuto mezzo secondo e resta finché non si tocca «Finito».
- Alla fine le immagini del massimo, tenute solo in memoria, vengono rilette dal lettore pesante. Entro 12°: media. Oltre: misura dubbia, non salvata. Se il pesante non parte: «una lettura sola».

## Strada del motore
- [x] Banco di prova con angoli noti
- [x] Modello del corpo articolato, misuratore, doppio controllo
- [ ] Confronto su Pietro con un goniometro o il telefono come inclinometro: scarto fisso per ogni angolo
- [ ] Modello anche nella guida dal vivo e nel conteggio, solo se le serie vere non peggiorano (`verifica.cjs`, `verifica-segui.cjs`)
- [ ] Sequenze rilette anche dal lettore pesante; più persone, luce scarsa
- [ ] Posizioni a terra e a testa in giù sul banco
- [ ] Curvatura della schiena: il busto rigido non la vede
- [ ] Due riprese della stessa posizione (di fronte e di profilo) fuse in una

## Rifare le prove
```
cd analisi-video && ./strumenti/banco/prepara.sh          # in /tmp/banco, o in $BANCO
python3 strumenti/banco/immagini.py readyplayer.me 1      # anche Michelle, Soldier, Xbot
python3 strumenti/banco/sequenze.py readyplayer.me s
node strumenti/banco/valuta.cjs /tmp/banco; node strumenti/banco/sequenze.cjs /tmp/banco; BANCO=/tmp/banco node strumenti/banco/accordo.cjs
node strumenti/verifica-misuratore.cjs                    # controlli senza immagini
```
`prepara.sh` e gli script Python riordinati per il repository non sono ancora stati rilanciati da zero. Le persone 3D sono esempi di three.js: si scaricano per la prova, non stanno nel repository né nell'app.
