# Classi di equivalenza e grafo di collegamento per un "flow" tra esercizi

Ultimo aggiornamento: 2026-10-07

**Stato: esplorativo, non applicato all'app.** Pietro ha chiesto di costruire questa classificazione e il grafo di collegamento PRIMA di deciderne l'uso in `generateSession`/`generateCheckupSession` (`lib/models/session_generator.dart`), per poterla "testare" a parte. Questo documento e l'artifact di esplorazione che lo accompagna sono quindi un materiale di lavoro, non una specifica già approvata per l'implementazione — nessuna riga di `lib/` è stata toccata per questo.

## 1. Obiettivo

Pietro ha chiesto che passare da un esercizio al successivo in una sessione generata sia "estetico e funzionale, mischiando anche gli esercizi in una sorta di danza", senza peggiorare (anzi possibilmente migliorando) la qualità dell'allenamento. L'approccio inizialmente proposto — taggare ciascuno degli 81 esercizi con una posizione di partenza/arrivo e usarlo direttamente nell'algoritmo — è stato scartato a favore di uno più semplice da costruire e da verificare prima di toccare il codice:

1. Raggruppare gli esercizi in **classi di equivalenza per posizione del corpo** (non per categoria/muscolo, che resta un asse ortogonale già esistente).
2. Costruire un **grafo tra le classi** (non tra gli 81 esercizi singolarmente): quali classi si collegano bene ad altre con una transizione fluida, e quali non si collegano (o si collegano solo con un "reset" costoso).
3. Verificare/testare questa struttura a parte, prima di decidere SE e COME usarla per ordinare una sessione generata.

## 2. Fonti e metodo

Questa classificazione non ha una fonte accademica unica da citare in blocco — è una sintesi per lo scopo specifico di questo progetto. Due riferimenti hanno guidato le scelte:

- **`anukalana-yoga-fondamenta.md`** (questo stesso repository): il principio cardine usato è quello di Anukalana secondo cui *"le transizioni tra le posizioni contano quanto le posizioni stesse"* — un flow si costruisce con poche posizioni "di destinazione" e molte transizioni fluide tra loro, alternando momenti dinamici (Shakti) e momenti di mantenimento (Shiva). La sezione 4 del grafo sotto riprende anche il pattern "assestamento dopo un backbend → torsione/ginocchia al petto" descritto lì.
- **Taxonomy generale delle posizioni del corpo umano** ([Wikipedia — List of human positions](https://en.wikipedia.org/wiki/List_of_human_positions)): in piedi, seduto, in ginocchio, accovacciato, supino, prono, su un fianco — usata come base lessicale per i nomi delle classi. Le classi specifiche per il calisthenics (appoggio prono sollevato/plank, quadrupedia, equilibrio su braccia, invertito, ponte/arco) sono un'estensione mia per questo catalogo, non prese da quella fonte.
- **Animal Flow** ([animalflow.com — The Six Components](https://animalflow.com/?p=50635)): confermato il principio generale (poche "forme" base, con "Switches & Transitions" come collante), ma la fonte pubblica non nomina le posizioni base né le regole di transizione in dettaglio (materiale riservato alla formazione certificata, come già per Anukalana) — usata quindi solo come conferma del *pattern*, non come fonte di dati specifici.

Stessa cautela editoriale già usata altrove in questo progetto (vedi `docs/ARCHITETTURA.md` sezione 20): quello che segue è la MIA classificazione per questo catalogo specifico di 81 esercizi, basata sulla lettura dei loro `cue`, non un sistema con validazione esterna. Va controllata da Pietro, soprattutto dove il confine tra due classi è meno netto (segnalato caso per caso sotto).

## 3. Le 10 classi di posizione

| Classe | Nome | Descrizione |
|---|---|---|
| `STA` | In piedi | Eretto su due piedi (incluse varianti in affondo o mezzo squat: il bacino resta relativamente alto e la base d'appoggio sono i piedi) |
| `SED` | Seduto / in ginocchio / accovacciato | Bacino basso o a terra, gambe piegate/distese/aperte davanti o sotto di sé, busto generalmente verticale — unisco seduto/in ginocchio/accovacciato perché passare dall'uno all'altro è sempre a costo basso (si tratta sempre di spostare il peso su una base a terra bassa) |
| `SUP` | Supino | Sdraiato sulla schiena |
| `PRO` | Prono | Sdraiato sulla pancia, NON in appoggio sollevato (vedi `APP` per quello) |
| `APP` | Appoggio prono sollevato (plank) | Su mani o avambracci + piedi, pancia verso il basso, corpo in linea o a V (pike) |
| `LAT` | Appoggio laterale (plank laterale) | Su un fianco, appoggio su avambraccio/mano e piede/ginocchio |
| `QUA` | Quadrupedia | Mani (o avambracci) e ginocchia a terra |
| `EQB` | Equilibrio su braccia da accovacciato | Mani/gomiti a terra, corpo sollevato in avanti, bacino sopra le braccia (crow, crane, elbow lever) |
| `INV` | Invertito libero | Verticale, a muro o libera — il corpo è sottosopra, in equilibrio su mani/braccia tese |
| `ARC` | Ponte / arco | Mani E piedi a terra, pancia verso l'alto, bacino sollevato (wheel pose) |

Nota su `Equipment.muro` (già presente nel modello `Exercise`): non è una classe separata qui — è un vincolo trasversale che si applica quando un esercizio in `STA` o `INV` richiede la prossimità fisica a un muro (verticale al muro, estensione spalle a muro, ponte a muro). Il grafo sotto non lo rappresenta esplicitamente: va semplicemente controllato sull'esercizio specifico se richiede il muro, usando il campo che il modello ha già.

## 4. Tutti gli 81 esercizi, classificati

Classe iniziale = classe finale per le tenute statiche. Per gli esercizi dinamici/di transizione (poche, segnalate) sono diverse: l'esercizio stesso è già "un pezzo di flow".

### Spinta (14)

| id | classe |
|---|---|
| pushup-ginocchia | APP |
| pushup-standard | APP |
| pike-pushup | APP |
| pike-pushup-rialzato | APP |
| planche-lean | APP |
| planche-lean-avanzata | APP |
| planche-tuck | APP |
| planche-tuck-avanzata | APP |
| planche-una-gamba | APP |
| planche-straddle | APP |
| planche-completa | APP |
| hspu-negativa | INV (muro) |
| hspu-parziale | INV (muro) |
| hspu-completa | INV (muro) |

### Trazione (6)

| id | classe |
|---|---|
| superman-wty | PRO |
| band-pull-apart | STA |
| rematore-fascia | STA |
| rematore-un-braccio-fascia | STA |
| lat-pulldown-fascia | STA |
| trazione-assistita-fascia | STA |

### Equilibrio (12)

| id | classe |
|---|---|
| verticale-al-muro | INV (muro) |
| verticale-libera | INV |
| verticale-shoulder-taps | INV (muro) |
| verticale-wall-walk | **APP → INV** (muro) — transizione: parte in plank con i piedi al muro, cammina con le mani indietro fino alla verticale |
| verticale-kick-up-al-muro | **STA → INV** (muro) — transizione: mani a terra, slancio di una gamba sale a verticale |
| crow-pose-su-rialzo | EQB |
| crow-pose-assistito | EQB |
| crow-pose-completo | EQB |
| crane-pose | EQB |
| elbow-lever-assistito | EQB |
| elbow-lever-una-gamba | EQB |
| elbow-lever-completo | EQB |

### Flessibilità (10)

| id | classe |
|---|---|
| anche-90-90 | SED |
| loto-half-passivo | SED |
| loto-half-attivo | SED |
| loto-assistito | SED |
| loto-completo | SED |
| spaccata-affondo | STA |
| spaccata-isometrie | STA |
| spaccata-range-profondo | STA |
| spaccata-assistita | **STA → SED** — range profondo, spesso con le mani a terra: più vicino a `SED` in uscita che a `STA` |
| spaccata-completa | SED — bacino a terra |

### Acrobazie (4) — già mini-flow al loro interno

| id | classe |
|---|---|
| acrobazie-animal-flow | QUA — bear/crab/kick-through restano nella famiglia mani-e-piedi a terra, ma è già di per sé una sequenza, non una tenuta |
| acrobazie-cartwheel-prep | **STA → QUA** — mani a terra una dopo l'altra |
| acrobazie-kick-up-laterale | **STA → INV** — come il kick-up ma laterale, slancio controllato |
| acrobazie-ruota | **STA → INV → STA** — round-trip completo, passa per l'inversione |

### Gambe (7)

| id | classe |
|---|---|
| squat-assistito | STA |
| squat-bulgaro | STA |
| pistol-squat-su-rialzo | STA |
| pistol-squat-assistito | STA |
| pistol-squat-parziale | STA |
| pistol-squat-negativo | STA |
| pistol-squat-completo | STA |

### Core frontale (9)

| id | classe |
|---|---|
| hollow-body-hold | SUP |
| l-sit-tuck-hold | SED |
| l-sit-una-gamba | SED |
| l-sit-completo | SED |
| v-sit | SED |
| dragon-flag-negativa | SUP |
| dragon-flag-tenuta-parziale | SUP |
| dragon-flag-ginocchia-piegate | SUP |
| dragon-flag-completo | SUP |

### Core posteriore (7) — catena ponte

| id | classe |
|---|---|
| estensione-spalle-a-muro | STA (muro) |
| ponte-spalle | SUP |
| ponte-testa | SUP |
| ponte-testa-mani-vicine | SUP |
| ponte-completo | **SUP → ARC** — il passo in cui la catena entra davvero nella classe "arco" |
| ponte-a-muro | **STA → ARC** (muro) — in piedi al muro, cammina con le mani lungo la parete fino al ponte |
| ponte-avanzato | ARC — approfondisce un arco già raggiunto |

### Bodyline (8) — catena plank, già ricca di micro-flow

| id | classe |
|---|---|
| plank-ginocchia-avambracci | APP |
| plank-avambracci | APP |
| plank-mani | APP |
| plank-sollevamento-gamba | APP |
| plank-sollevamento-braccio | APP |
| plank-updown | APP — transizione continua avambracci↔mani, GIÀ un piccolo flow dentro un solo esercizio |
| plank-declinato | APP |
| plank-ginocchio-al-petto | APP |

### Core laterale (4)

| id | classe |
|---|---|
| plank-laterale-ginocchio-avambraccio | LAT |
| plank-laterale-avambraccio | LAT |
| plank-laterale-ginocchio-al-petto | LAT |
| plank-laterale-abduzione-gamba | LAT |

## 5. Il grafo tra le classi

Ogni riga è un collegamento "A può fluire in B" con un costo indicativo (**basso** = transizione naturale quasi a costo zero, **medio** = richiede un passaggio deliberato ma è un movimento standard, non un reset completo) e il motivo. Le coppie non elencate sono considerate "non dirette": per andare dall'una all'altra si passa da una terza classe (es. `INV → LAT` non è diretto: passa per `STA` o `APP`), oppure richiedono un reset vero e proprio (sdraiarsi di nuovo da zero) che rompe il flow — in quel caso, nella sessione generata, è più onesto accettare un piccolo stacco (un respiro di recupero più lungo) piuttosto che forzare una transizione posticcia.

| Da | A | Costo | Perché |
|---|---|---|---|
| STA | SED | basso | Sedersi/accovacciarsi è il movimento più comune che esista, in entrambe le direzioni |
| STA | QUA | basso | Piegarsi in avanti, mani a terra — ingresso naturale alla famiglia "mani e piedi/ginocchia a terra" |
| STA | APP | medio | Stesso ingresso di STA→QUA ma con un passo/salto indietro dei piedi (il "Saluto al sole" di `anukalana-yoga-fondamenta.md` fa esattamente Montagna → Uttanasana → plank) |
| STA | INV | medio | Kick-up (slancio di una gamba) — già usato in catalogo (`verticale-kick-up-al-muro`, `acrobazie-kick-up-laterale`) |
| STA | ARC | medio | Solo con il muro come appoggio (`ponte-a-muro`): cammina con le mani lungo la parete |
| SED | QUA | basso | Passare da seduti/accovacciati a mani-e-ginocchia è un semplice spostamento del peso in avanti |
| SED | EQB | basso | Crow pose/elbow lever partono proprio da accovacciati, mani a terra (vedi i `cue` di `crow-pose-assistito`, `elbow-lever-assistito`) |
| SED | SUP | basso | Sdraiarsi all'indietro da seduti, o il contrario (sedersi) |
| QUA | APP | basso | Solo sollevare le ginocchia — la transizione più economica di tutte (Gatto-Mucca → plank, già nel repertorio Anukalana) |
| QUA | PRO | basso | Scendere dalle mani al petto a terra |
| APP | PRO | basso | Scendere il petto a terra dal plank (il fondo di un piegamento) |
| APP | INV | medio | Camminare con le mani verso un muro fino a verticale (`verticale-wall-walk`, già in catalogo) |
| APP | EQB | medio | Spostare il peso avanti/in basso da un plank verso un accovacciamento con le braccia — più naturale passando per `SED`, ma un collegamento diretto è plausibile come micro-transizione |
| LAT | APP | basso | Ruotare dal fianco al plank frontale (e il contrario) è un movimento standard nei circuiti core |
| LAT | SUP | basso | Rotolare dal fianco sulla schiena |
| PRO | SUP | basso | Rotolarsi (rolling): il collegamento più universale tra le due posizioni sdraiate |
| SUP | ARC | medio | La catena ponte lo fa esplicitamente (`ponte-completo`): da supino, spingendo su mani e piedi |
| ARC | SED | medio | Assestamento dopo un arco/backbend — coerente con `anukalana-yoga-fondamenta.md` sezione 2.5/4 (torsione seduta, ginocchia al petto dopo un backbend) |

Diagramma sintetico (nodi = classi, non esercizi):

```
STA ── SED ── QUA ── APP ── PRO
 │      │      │      │
 │      │      └──────┘
 │      ├── EQB        └── INV
 │      └── SUP           (via STA o APP)
 │            │
 └── INV      ├── ARC ── SED (assestamento)
 └── ARC(muro)│
            LAT ── APP/SUP
```

(Il diagramma testuale sopra è solo un'anteprima: l'artifact di esplorazione allegato mostra il grafo vero e navigabile, con gli esercizi dentro ciascuna classe.)

## 6. Cosa NON c'è ancora, deliberatamente

- **Nessuna modifica a `lib/`**: né un campo "classe di posizione" su `Exercise`, né un uso di questo grafo in `generateSession`/`generateCheckupSession`. Richiesta esplicita di Pietro: prima testare la classificazione a parte.
- **Nessun peso quantitativo sui costi** (solo "basso"/"medio" qualitativo): se Pietro confermasse l'approccio, andrebbe deciso se serve davvero un numero (per un algoritmo che minimizza il costo totale di una sequenza) o se basta un vincolo binario (collegato/non collegato).
- **Nessuna decisione su acrobazie/animal-flow come "classi dinamiche"**: questi 4 esercizi sono già mini-flow (attraversano più classi da soli) — se l'idea viene confermata, andrebbe deciso se trattarli come nodi normali (classificati sulla classe dominante, come fatto qui) o come "ponti" speciali nel grafo stesso.
- **Il vincolo `Equipment.muro`** non è incrociato automaticamente col grafo in questo documento: va sempre controllato esercizio per esercizio.

## 7. Domande aperte per Pietro, da validare "testando" questa struttura

1. I costi "basso/medio" assegnati sopra corrispondono alla sensazione reale di fluidità, o alcuni vanno corretti?
2. `SED` unisce seduto/in ginocchio/accovacciato in una sola classe per semplicità — va bene, o ci sono casi in cui andrebbero distinti (es. un ginocchio dolorante rende "in ginocchio" diverso da "accovacciato")?
3. Gli esercizi di transizione (wall-walk, kick-up, cartwheel, ponte-completo/a-muro) sono trattati come "ponti" tra due classi: è il modo giusto di vederli, o preferiresti trattarli come una classe propria ("transizione") invece che un collegamento tra due classi?
4. Se l'impressione è positiva, il passo successivo naturale sarebbe un piccolo prototipo che ordina una sessione esistente seguendo il grafo (senza ancora toccare l'app) per vedere come "sente" in pratica — o preferisci guardare prima il grafo/le classi da solo?
