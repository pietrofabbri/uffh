# Architettura — app di allenamento (Flutter)

Documento pensato per essere leggibile e utilizzabile anche senza il contesto
della conversazione originale (chat con Claude, progetto "Attività fisica" su
claude.ai) — include le decisioni prese, il perché, e le fonti pubbliche usate.

## 1. Cos'è e perché è cambiato

Il progetto nasce da un piano di allenamento a corpo libero personale
(3 sedute A/B/C, vedi `docs/piano-allenamento-storico.md` se presente nel
repo) inizialmente pubblicato come pagina web con salvataggio automatico
lato claude.ai. È stato riprogettato da zero come **app Android nativa**
(Flutter) perché:

1. Deve generare/bilanciare l'allenamento a partire da **livello del
   praticante e obiettivi per categoria** (forza, flessibilità, equilibrio,
   muscolo specifico...), non da tre sedute scritte a mano.
2. Attrezzatura reale disponibile: **pavimento, muro, fascia elastica** —
   niente più taniche/bottiglie d'acqua.
3. Deve poter diventare **utilizzabile da chiunque**, non solo cucita su un
   singolo utente (restando comunque perfetta per il caso d'uso originale).
4. I dati generati devono poter **arrivare a Claude** per essere incrociati
   con altri progetti dell'utente (vedi sezione 4).
5. Va tenuta una documentazione rigorosa, pushabile su GitHub fin
   dall'inizio (questo repository).

## 2. Modello dei dati: categorie indipendenti, non un punteggio unico

Ispirato al metodo di valutazione pubblico descritto da
[bodyweighttrainingarena.com](https://bodyweighttrainingarena.com/calisthenics-level-assessment/):
invece di un livello globale, si valutano **categorie indipendenti**, ognuna
con la propria scala — perché la forza/abilità reale di una persona non è
mai uniforme tra un movimento e l'altro ("un punteggio unico nasconde il
divario"). Le categorie usate in questo progetto (`lib/models/category.dart`):

- Spinta (push-up, dip, verticale...)
- Trazione (rematore, trazioni...)
- Core — frontale, laterale, posteriore (tre angolazioni distinte)
- Bodyline (tensione globale, tipo plank)
- Gambe (squat, affondi, verso il pistol squat)
- Flessibilità (loto, spaccate...)
- Equilibrio (verticale, crow, cossack...)

Ogni esercizio (`lib/models/exercise.dart`) appartiene a UNA categoria, ha un
livello relativo (0 = più semplice) e opzionalmente un `prerequisiteId` — lo
stesso pattern "categoria × livelli × prerequisiti" descritto pubblicamente
da [Titans Grip](https://www.titans-grip.com/tools/skill-progression/) per i
loro skill tree (5 categorie × 5 tier, con prerequisiti espliciti tra
skill). I contenuti proprietari di quei tool NON sono stati copiati: solo il
pattern strutturale.

Ispirazione più ampia sul concetto di "obiettivi → attrezzatura → programma
generato automaticamente" viene da [Calistree](https://calistree.com/)
(1.100+ esercizi taggati per muscolo/articolazione/attrezzatura, "skill
tree" di progressioni, routine categorizzate per livello/obiettivo/
attrezzatura) — anche qui, solo il pattern, non i dati.

## 3. Attrezzatura: dalle taniche alla fascia elastica

Con pavimento + muro + fascia elastica restano pienamente allenabili tutte
le categorie sopra. La fascia si usa in due modi (fonti:
[NASM](https://www.nasm.org/resource-center/exercise-library/band-assisted-pull-up),
[Berg Movement](https://www.bergmovement.com/calisthenics-blog/resistance-band-bible-calisthenics-exercises)):

- **Assistenza** (riduce il carico): per chi non è ancora pronto per il
  movimento a corpo libero pieno (es. verso la trazione).
- **Resistenza aggiuntiva**: tenuta in tensione durante l'esercizio (rematore,
  curl, push-up con fascia sulla schiena) — sostituisce le taniche/bottiglie
  senza bisogno di pesi liberi.

## 4. Come i dati arrivano a Claude (senza un backend dedicato)

Decisione presa: **sincronizzazione tramite Google Drive/Sheets**, non un
backend proprietario. L'app scrive periodicamente i dati di progresso
(livelli per esercizio, sedute completate, note) in un file/foglio su
Google Drive dell'utente; un agente Claude con il connettore Google Drive
collegato può leggerlo quando serve incrociare i dati con altri progetti.
Non richiede server da gestire — solo (lato utente) un progetto Google
Cloud con OAuth client configurato per l'app (passo che l'utente deve fare
di persona, Claude non può creare credenziali Google per conto terzi).

Questo è ancora **da implementare** (vedi `docs/ROADMAP.md`): lo scheletro
attuale non ha ancora nessuna dipendenza di rete o di storage.

## 5. Perché Flutter, e come si compila un APK

Scelta: **Flutter**, per poter eventualmente estendere l'app a iOS/web in
futuro con la stessa base di codice, mantenendo un solo linguaggio (Dart) e
un solo albero di widget.

Compilare un APK richiede l'SDK Android — non disponibile nella sandbox
cloud in cui questo scheletro è stato scritto. La build reale avviene
tramite **GitHub Actions** (gratuito: illimitato su repository pubblici,
2.000 minuti/mese sulla free tier per repository privati — una build
Flutter richiede in genere 3-8 minuti, quindi ampiamente sufficiente per un
uso occasionale):

1. **`bootstrap.yml`** — da eseguire UNA VOLTA a mano (tab "Actions" →
   "Bootstrap piattaforma Android" → "Run workflow"): genera la cartella
   `android/` (mancante in questo repo perché nessun ambiente disponibile
   poteva generarla ed è meglio lasciarlo fare al runner GitHub, che ha
   Flutter reale) e la committa nel repository.
2. **`build-apk.yml`** — gira a ogni push su `main` (o manualmente):
   compila un **APK di debug** (nessuna firma di release richiesta,
   installabile via sideload abilitando "fonti sconosciute" su Android) e
   lo allega come artifact scaricabile dalla pagina della run.

Una build APK **firmata per il Play Store** è un passo successivo
volontario (richiede generare un keystore e configurare i secret del
repository) — non necessario per uso personale via sideload.

## 6. Cosa NON è stato copiato / limiti di questa ricerca

- Nessun contenuto testuale o dato proprietario di Calistree/Titans
  Grip/altre app commerciali è stato riprodotto: solo pattern strutturali
  descritti pubblicamente nelle loro pagine di marketing/documentazione.
- Libri di riferimento più rigorosi sulla programmazione calisthenics per
  obiettivo (es. *Overcoming Gravity* di Steven Low, *Convict Conditioning*
  di Paul Wade) non sono liberamente consultabili online: se disponibili
  all'autore del progetto, condividerne indice/estratti aiuterebbe a
  fondare il motore di progressione su basi più rigorose.
- Dataset pubblici di esercizi con media riutilizzabili, individuati ma non
  ancora integrati:
  [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (licenza
  Unlicense/pubblico dominio, 800+ esercizi con immagini) e
  [hasaneyldrm/exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset)
  (1.324 esercizi con GIF animate, ma media © Gym Visual — richiede
  mantenere l'attribuzione e non è adatto a un uso pubblico/commerciale
  senza licenza propria).

## 7. Perché Flutter è pinnato a una versione precisa in CI

`bootstrap.yml` e `build-apk.yml` usano entrambi `flutter-version: '3.24.x'`
(non `channel: stable`, che prende sempre l'ultima release). Motivo:
generando `android/` con una Flutter troppo recente, il template usa Kotlin
DSL (`build.gradle.kts`) invece del classico Groovy (`build.gradle`), e al
momento in cui questo progetto è stato messo in piedi la toolchain
Gradle/Kotlin DSL su GitHub Actions non era abbastanza matura da compilare
senza errori. Pinnare la stessa versione in entrambi i workflow (chi genera
`android/` e chi lo compila) evita il disallineamento.

Questo pinning riguarda solo l'ambiente CI. L'ambiente locale di sviluppo
(vedi sezione 8) può restare su una Flutter più recente — a un costo:
se mai si eseguisse `flutter create`/`flutter run` localmente in un modo
che rigenera `android/` (non capita con il normale `flutter run -d chrome`
o `flutter test`), si rischierebbe di ricommittare un `android/` in Kotlin
DSL generato dalla Flutter locale, reintroducendo lo stesso problema. Se
capita: rigenerare `android/` con `bootstrap.yml` (che usa la Flutter
pinnata) invece che localmente.

## 8. Provare l'app senza scaricare/installare un APK a ogni modifica

Tre modi, in ordine di comodità crescente (e setup iniziale crescente):

1. **Anteprima web (`deploy-web.yml`)** — implementato. Ogni push su
   `main` pubblica una build web su GitHub Pages
   (`https://pietrofabbri.github.io/uffh/`): basta aprire il link nel
   browser del telefono o del computer, nessuna installazione. Richiede
   che in Settings → Pages del repository la "Source" sia impostata su
   "GitHub Actions" (passo manuale una tantum, non automatizzabile da
   YAML).
2. **Ambiente Flutter locale (VS Code)** — implementato per lo sviluppo:
   Flutter installato via `brew install --cask flutter` (che collega da
   solo `flutter`/`dart` al PATH), estensione `Dart-Code.flutter` per VS
   Code, SDK Android riusato dall'installazione Android Studio esistente.
   `flutter run -d chrome` per iterare con hot reload senza toccare il
   telefono; `flutter test` per la suite di test. Non compila ancora per
   Android in locale (richiederebbe allineare la Flutter locale, più
   recente, con quella pinnata in CI — vedi sezione 7 — o accettare di
   rigenerare `android/` in locale con tutti i rischi che comporta).
3. **Telefono via debug wireless (Android 11+)** — opzione futura, non
   ancora impostata: da "Opzioni sviluppatore" abilitare "Debug wireless",
   fare il pairing (`adb pair`) e poi `flutter run` punta al telefono reale
   via Wi-Fi invece che via USB. Utile quando serve testare qualcosa che
   nel browser non si comporta come sul dispositivo vero (notifiche, TTS,
   sensori) — proprio il caso della sessione guidata della sezione 9,
   quindi probabile prossimo passo pratico.

## 9. Sessione guidata a respiro sincronizzato

Deciso con l'utente il 2026-09-19: l'allenamento è una sequenza di passi
(`lib/models/session.dart`) — esecuzione di un esercizio (`ExerciseStep`)
o recupero (`RecoveryStep`) — fatta scorrere da un motore
(`lib/models/session_player.dart`) che guida voce, conteggio e respiro.

**Struttura settimanale**: preferito un flow continuo (mobilità/esercizi
soft come recupero attivo, alternati a esercizi più impegnativi, senza
interruzioni nette) rispetto a blocchi separati mobilità/esercizi/yoga —
coerente con un allenamento in stile vinyasa, dove il respiro lega i
movimenti invece di segmentarli. I 10 minuti di yoga restano un ancoraggio
fisso della sessione (non ancora modellati: la routine yoga varia seduta
per seduta — vedi `docs/ROADMAP.md` punto 7 — quindi non si presta allo
stesso schema `SessionStep` finché non ha una struttura più ripetibile).
Eccezione al respiro scandito: un tentativo vicino al massimale su un
nuovo esercizio dovrebbe restare a respiro libero (`BreathPacing.libero`),
perché forzare il ritmo del respiro in quel caso sarebbe controproducente.

**Respiro scandito da toni** (`assets/audio/inspiro.wav`, `espiro.wav`,
generati come toni sintetici tipo campana/singing-bowl, non registrazioni):
recupero sempre a respiro libero (nessun tono); esercizi "soft" un atto
respiratorio ogni 5 secondi; esercizi "hard" ogni 2 secondi
(`BreathPacing`, `lib/models/breathing.dart`). Il blocco di recupero
avanza da solo dopo una durata suggerita (`RecoveryStep.suggestedDuration`,
30-60s) — decisione esplicita dell'utente: NON aspetta un tocco manuale.

**Voce**: sintesi vocale del telefono in italiano (`flutter_tts`), non un
servizio esterno — coerente con la scelta "niente backend dedicato" della
sezione 4. Annuncia il nome dell'esercizio a ogni cambio passo e i secondi
rimanenti solo nei momenti chiave (a metà passo, per passi più lunghi di
20s, e l'ultimo conto alla rovescia 5-4-3-2-1), non a intervalli fissi, per
non essere invasiva.

**Design del motore**: `TrainingSessionPlayer.stateAt(Duration elapsed)` è
una funzione pura del tempo trascorso, senza `Timer` né stato mutabile —
lo stesso principio di `ProgressController` (sezione 2): è quello che
permette di testare fasi di respiro e annunci con `Duration` arbitrarie in
`test/session_player_test.dart`, senza montare widget né aspettare timer
reali. Il collegamento a un `Timer` vero, alla voce e ai toni vive separato,
in `SessionPlaybackController` (`lib/models/session_playback_controller.dart`)
e nella UI (`lib/screens/session_screen.dart`).

**Non ancora fatto**: `demoFlowSession` (in `lib/models/session.dart`) è
una sessione dimostrativa sui 4 esercizi seed, per provare l'engine
end-to-end — non un vero piano settimanale. Generare sessioni reali dal
database di esercizi (una volta più ampio, vedi `docs/ROADMAP.md` punto 3)
è un passo successivo.

### 9.1 Aggiustamenti dopo la prima prova pratica (2026-09-21)

- **Pacing "soft" accorciato da 5s a 4s per atto respiratorio**
  (`BreathPacing.soft.breathPhaseDuration`): alla prima prova reale il
  ritmo a 5s risultava troppo lento. Il pacing "hard" (2s) resta invariato.
- **Comandi avanti/indietro tra un passo e l'altro**
  (`SessionPlaybackController.skipToNextStep`/`skipToPreviousStep`,
  pulsanti nella `session_screen.dart`): "avanti" salta all'inizio del
  passo successivo; "indietro" torna all'inizio del passo corrente, o a
  quello precedente se siamo nei primi 3 secondi del passo corrente
  (comportamento comune nei lettori multimediali). Un salto azzera gli
  annunci/toni "in sospeso" (non riannuncia soglie del tratto saltato) e
  funziona sia in pausa che durante la riproduzione.
- Per rendere possibili i salti, `SessionPlaybackController` non legge più
  l'elapsed direttamente da `Stopwatch` (che misura solo tempo reale
  trascorso da quando è partito, non è "riavvolgibile"): tiene un
  `_baseElapsed` congelato più uno `Stopwatch` che misura solo il tratto
  dall'ultimo avvio/salto — l'elapsed vero è la somma dei due. Il motore
  puro (`TrainingSessionPlayer`) non cambia: ha solo un nuovo metodo,
  `startOf(stepIndex)`, che dà l'istante di inizio di un passo qualsiasi.

## 10. Punteggi per muscolo/abilità e prerequisiti multipli (obiettivi composti)

Deciso con l'utente il 2026-09-22: oltre a `FitnessCategory` (che resta,
per organizzare le schermate in "Spinta"/"Trazione"/ecc.) e al livello
dentro una categoria, ogni `Exercise` porta ora `scores`: quanto allena
ciascuna combinazione muscolo × abilità (`lib/models/muscle.dart`,
`lib/models/ability.dart`), su una scala 0-3. Le abilità sono forza,
flessibilità, equilibrio, coordinazione — ortogonali alla categoria
("spinta" è un pattern di movimento, "forza" è un tipo di capacità: un
esercizio di spinta può allenare forza E equilibrio insieme, es. la
verticale). L'elenco dei muscoli è allineato alla tassonomia di
free-exercise-db (sezione 3) per facilitare un futuro import.

`ProgressController.abilityScoreFor(muscle, ability, allExercises)` somma
i punteggi tra gli esercizi ACQUISITI — risponde a "quanta forza ho
costruito sulle spalle", indipendentemente da quale categoria/catena ha
portato quel lavoro. `musclesCovered` elenca i muscoli presenti nel
database attuale, per popolare una vista "per muscolo" senza doverli
elencare a mano.

**Prerequisiti**: `Exercise.prerequisiteId` (singolo) è diventato
`Exercise.prerequisiteIds` (un `Set<String>`): un esercizio si sblocca
solo se TUTTI i suoi prerequisiti sono acquisiti (grafo vero — AND fra
prerequisiti — non solo una catena). Motivazione diretta dell'utente: un
obiettivo composto come la verticale libera richiede SIA un prerequisito
di equilibrio (verticale al muro) SIA uno di forza spinta (piegamento
standard) — due catene diverse, anche di categorie diverse, che devono
convergere. `seedExercises` in `exercise.dart` include `verticale-libera`
come esempio concreto di questo pattern.

Non ancora implementato: rilevamento di cicli nel grafo dei prerequisiti
(se mai un dataset importato ne introducesse uno per errore, `isUnlocked`
si limiterebbe a non sbloccare mai quell'esercizio, senza segnalarlo) — da
tenere presente quando si importerà un dataset esterno (punto 1 di
`docs/ROADMAP.md`). Una UI dedicata per esplorare i punteggi per
muscolo/abilità (es. una vista "quanto equilibrio ho sulle gambe") non è
ancora stata costruita: per ora `abilityScoreFor`/`musclesCovered` sono
solo motore, senza schermata.

## 11. Affinamento schema attrezzatura/muscoli/categorie, prima del popolamento (2026-09-22)

Prima di avviare il popolamento vero del database (`docs/ROADMAP.md`
punto 1), l'utente ha rivisto e approvato quattro parametri dello schema
che lo regolano, sulla base della ricerca fonti di
`ricerca-fondamenta-redesign.md` (sezioni 3-4, progetto Claude):

1. **Nuova `FitnessCategory.acrobazie`**: prima non esisteva nessuna
   categoria per l'obiettivo trasversale "acrobazie" (uno dei 4 di
   `piano-allenamento.md`, insieme a loto/verticale/spaccate). A
   differenza di equilibrio/flessibilità, coordinazione era presente solo
   come `Ability` (punteggio), senza una propria catena propedeutica: ora
   ha una `FitnessCategory` dedicata, coerente col trattamento delle
   altre skill trasversali.
2. **`Muscle.dorsaliMedi`**: aggiunto per separare "lats" (`dorsali`,
   trazioni verticali) da "middle back" (romboidi/trapezio medio, lavoro
   dei rematori orizzontali) — due valori distinti nello schema di
   free-exercise-db (verificato su `schema.json` il 2026-09-22), prima
   collassati insieme su `dorsali`.
3. **`Equipment` semplificato**: rimosso `Equipment.corpoLibero`. Il
   corpo è sempre disponibile per chiunque, quindi non è mai un vincolo
   di filtro reale — tenerlo come valore esplicito produceva incoerenze
   (alcuni esercizi a corpo libero lo includevano nel set, altri no, es.
   `rematore-fascia` prima del fix). Ora un insieme vuoto significa "solo
   corpo libero"; `Equipment` elenca solo `muro` e `fasciaElastica`, le
   uniche due voci che restringono davvero cosa è allenabile.
4. **Import in due livelli**: dato che free-exercise-db non ha alcun
   concetto di `scores` (muscolo × abilità) né di `prerequisiteIds` —
   solo `primaryMuscles`/`secondaryMuscles`, `equipment`, `level`
   assoluto (beginner/intermediate/expert, non convertibile nel nostro
   `level` relativo alla catena) — l'import automatico può popolare in
   massa un **catalogo** (id/nome/muscoli/attrezzatura/istruzioni,
   navigabile ma non usato per generare sedute), mentre `scores` e
   `prerequisiteIds` restano curatela manuale per il sottoinsieme
   **programmato** che entra davvero nel motore/nelle sedute generate.
   Decisione esplicita dell'utente per evitare un motore che sembra
   "intelligente" su punteggi in realtà non verificati.

Questi 4 punti erano gli unici parametri dello schema considerati aperti
prima del popolamento vero del database — la struttura di fondo
(categoria × livello × prerequisiti-grafo, muscolo × abilità) resta
quella descritta in sezione 10.

## 12. Popolamento del database: catene curate + script di import (2026-09-22)

Eseguito il piano approvato in sezione 11 (punto 4), con un adattamento
pratico scoperto durante l'esecuzione.

**Catene curate a mano, complete dalla base al traguardo** (in
`seedExercises`, `lib/models/exercise.dart`), con `scores`/
`prerequisiteIds` reali:

- **Verticale** (`FitnessCategory.equilibrio`): wall walk → verticale al
  muro → tap alle spalle al muro → kick-up al muro → verticale libera (5
  esercizi, gli ultimi due preesistenti sono stati ricollegati alla nuova
  catena — `verticale-libera` ora dipende da `verticale-kick-up-al-muro`
  invece che direttamente da `verticale-al-muro`).
- **Loto** (`FitnessCategory.flessibilita`): 90/90 transitions → half
  lotus passivo → half lotus attivo senza mani → lotus assistito → lotus
  completo (5 esercizi), trascritta da `piano-allenamento.md`.
- **Spaccate** (stessa categoria, catena parallela): affondo/half split →
  isometrie → range più profondo → spaccata assistita → spaccata
  completa (5 esercizi), trascritta da `piano-allenamento.md`.
- **Acrobazie** (`FitnessCategory.acrobazie`, nuova): animal flow →
  cartwheel prep → kick-up laterale → ruota completa (4 esercizi),
  costruita da zero (non c'era una fonte scritta da Pietro per questa,
  solo il blocco "Prima acrobazia" della seduta C in
  `piano-allenamento.md`) — l'ultimo step porta un avviso esplicito a non
  provarlo da soli senza supervisione.

Totale `seedExercises`: 22 (5 preesistenti + 17 nuovi). Spinta/trazione/
gambe restano ridotte a pochi esempi: quel volume è compito del catalogo
sotto, non di questa lista curata.

**Import "catalogo" — bloccato dall'ambiente di Claude, spostato in uno
script che esegui tu**: il piano prevedeva un import meccanico diretto da
free-exercise-db. In pratica, sia gli strumenti di lettura web di Claude
(troncano/non filtrano in modo affidabile un file JSON di ~870 elementi)
sia l'accesso di rete dell'ambiente cloud dove gira Claude (proxy che
blocca `raw.githubusercontent.com`, verificato con un test diretto) non
permettono di scaricare ed elaborare l'intero dataset da qui. Soluzione:
- **`lib/models/catalog_exercise.dart`**: nuova classe `CatalogExercise`
  (id/nome/muscoli/attrezzatura/istruzioni, NIENTE `scores`/
  `prerequisiteIds` — la fonte non li ha) — non entra nel motore di
  progressione, solo per una futura schermata di consultazione libera.
- **`tool/import_free_exercise_db.dart`**: script Dart pronto
  (`dart run tool/import_free_exercise_db.dart`) che scarica
  `exercises.json`, filtra `equipment` su `body only`/`bands`, mappa i
  muscoli sulla nostra tassonomia e scrive `lib/data/catalog_exercises.dart`.
  Va eseguito da un terminale con Internet vero (il tuo Mac), non da qui.
  Richiede il pacchetto `http` (aggiunto ai `dev_dependencies`).
- **`lib/data/catalog_exercises.dart`**: per ora un placeholder (lista
  vuota), così il progetto compila anche prima di lanciare lo script;
  verrà sovrascritto dallo script stesso quando lo esegui.

Prossimo passo pratico per Pietro: `flutter pub get` (per scaricare
`http`), poi `dart run tool/import_free_exercise_db.dart` dal proprio
terminale.

## 13. Generazione reale delle sessioni (2026-09-22)

Sostituito `demoFlowSession` come sessione lanciata dall'app
(`lib/screens/home_screen.dart`) con `generateSession`
(`lib/models/session_generator.dart`), che compone una `TrainingSession`
vera dal database di esercizi (`seedExercises`, ora 22 — sezione 12) e
dai progressi correnti (`ProgressController`), invece di una sequenza
fissa. `demoFlowSession` resta in `session.dart` come esempio/fixture, non
più collegata all'app.

**Algoritmo (funzione pura, testata in `test/session_generator_test.dart`,
stesso principio di `TrainingSessionPlayer.stateAt`)**: scorre le
categorie in un ordine pensato per alternare lavoro hard e soft (non a
blocchi separati, coerente con la sezione 9), e per ciascuna chiede a
`ProgressController.nextStepFor` il prossimo esercizio sbloccato-non-
acquisito; le categorie ancora senza esercizi (coreFrontale/coreLaterale/
corePosteriore/bodyline/gambe) vengono saltate senza errori. Ogni
esercizio scelto diventa un `ExerciseStep` (hard, 40s, tranne
flessibilità che è soft, 60s), con un `RecoveryStep` tra un esercizio e
il successivo. Se un giro completo delle categorie non basta a
raggiungere la durata target (default 20', coerente con "20' sostanza"
di `piano-allenamento.md`), rifà un altro giro — ripetere lo stesso
esercizio è normale (un secondo "set") — fino a un tetto di round per
evitare loop quando il database non ha abbastanza contenuto sbloccato.

**Numeri non ancora tarati su una prova pratica** (a differenza del
pacing del respiro, sezione 9.1): 40s/60s per esercizio e l'ordine delle
categorie sono ipotesi ragionevoli di partenza, non richieste
esplicitamente da Pietro — da aggiustare dopo che li prova sul
dispositivo, con lo stesso processo già usato per il pacing (5s→4s).

**Non ancora affrontato**: uno "scheduling" settimanale vero (quante
sessioni a settimana, giorni di riposo) — `generateSession` produce UNA
sessione bilanciata al momento della chiamata, non un calendario. Per ora
l'utente rilancia la generazione ogni volta che si allena (il pulsante in
`home_screen.dart` la rigenera a ogni tocco, riflettendo i progressi nel
frattempo).

## 14. Grafo dei prerequisiti, disegnato nell'app (2026-09-22)

Su richiesta di Pietro ("mettiamola direttamente nell'applicativo"),
aggiunta una schermata che disegna per davvero il grafo dei prerequisiti
di tutti i `seedExercises` insieme (non filtrato per categoria: serve
proprio a mostrare gli obiettivi composti che attraversano più categorie,
es. `verticale-libera`), raggiungibile dall'icona 🔗 nella app bar della
home.

- **`lib/models/graph_layout.dart`** (`computeGraphLayout`, funzione
  pura, testata in `test/graph_layout_test.dart`): calcola un layout "a
  livelli", non force-directed. La colonna di un esercizio è la sua
  profondità nel grafo dei prerequisiti (0 = nessun prerequisito,
  altrimenti 1 + la profondità massima — non minima — tra i suoi
  prerequisiti: un obiettivo composto va oltre il PIÙ profondo dei suoi
  prerequisiti). Dentro una colonna, i nodi sono ordinati per categoria
  poi nome, per un risultato deterministico. Protezione difensiva contro
  cicli (gap noto, sezione 10): un ciclo tronca la ricorsione invece di
  entrare in loop infinito, senza diagnosticarlo esplicitamente.
- **`lib/screens/graph_screen.dart`** (`GraphScreen`): disegna nodi
  (`Card` posizionate con `Positioned` dentro uno `Stack`) e archi
  (`CustomPainter`, curve di Bézier con una piccola freccia), dentro un
  `InteractiveViewer` per pan/zoom — nessuna libreria esterna di grafi.
  Bordo colorato = stato di progressione (locked/unlocked/mastered,
  stessa logica di `CategoryScreen`); pallino colorato = categoria.
  Toccando un nodo si apre un pannello con dettagli (livello,
  prerequisiti per nome, cue, tips).

Le coordinate pixel dei nodi e degli archi sono calcolate dalla STESSA
formula in entrambi i punti (colonna/riga → offset), non da geometria
letta a runtime da widget già disegnati: evita per costruzione il classico
bug "la linea non combacia con la casella".

## 15. Nuove skill: planche, pistol squat, L-sit/dragon flag, crow/elbow lever, HSPU, ponte (2026-09-23)

Decisioni prese con Pietro il 2026-09-23 (dettaglio completo in
`ricerca-fondamenta-redesign.md` del progetto Claude, sezione 8), poi
implementate lo stesso giorno: 30 nuovi esercizi curati a mano aggiunti a
`seedExercises` (`lib/models/exercise.dart`), portando il totale da 22 a
52. Nessuna modifica al modello dati: stesso schema `Exercise` di sempre
(`category`, `equipment`, `level`, `prerequisiteIds`, `scores`, `cue`,
`tips`).

**Vincolo attrezzatura confermato**: front lever, back lever, muscle-up,
one-arm pull-up e human flag restano escluse dal catalogo — richiedono
una sbarra o anelli per appendersi, non presenti nell'`Equipment` attuale
(solo `muro` e `fasciaElastica`). Se in futuro si aggiungesse una sbarra,
andrebbe prima esteso l'enum `Equipment`.

**Nuove catene, per categoria**:

- **`FitnessCategory.spinta`** (prima 2 esercizi, ora 10): due catene si
  diramano entrambe da `pushup-standard` — planche (`planche-lean` →
  `planche-tuck` → `planche-tuck-avanzata` → `planche-straddle` →
  `planche-completa`) e handstand push-up (`pike-pushup` →
  `hspu-negativa` → `hspu-completa`). `hspu-negativa` è un altro esempio
  di obiettivo composto (sezione 10): richiede sia `pike-pushup`
  (spinta) sia `verticale-al-muro` (equilibrio).
- **`FitnessCategory.gambe`** (prima vuota, ora 5 esercizi): prima catena
  della categoria, pistol squat (`squat-assistito` → `squat-bulgaro` →
  `pistol-squat-assistito` → `pistol-squat-negativo` →
  `pistol-squat-completo`).
- **`FitnessCategory.coreFrontale`** (prima vuota, ora 7 esercizi): prima
  catena della categoria — L-sit (`l-sit-tuck-hold` → `l-sit-una-gamba`
  → `l-sit-completo`), da cui si diramano `v-sit` e la catena dragon flag
  (`dragon-flag-negativa` → `dragon-flag-ginocchia-piegate` →
  `dragon-flag-completo`).
- **`FitnessCategory.equilibrio`** (prima 5 esercizi, ora 10): prosegue
  oltre la catena verticale con `crow-pose-assistito` (prerequisito
  incrociato da `pushup-standard`, indipendente dalla catena verticale)
  → `crow-pose-completo`, da cui si diramano `crane-pose` e la catena
  elbow lever (`elbow-lever-assistito` → `elbow-lever-completo`).
- **`FitnessCategory.corePosteriore`** (prima vuota, ora 5 esercizi):
  prima catena della categoria, ponte/wheel pose (`ponte-spalle` →
  `ponte-testa` → `ponte-completo` → `ponte-a-muro` →
  `ponte-avanzato`).

Restano vuote/ridotte `trazione` (1 esercizio), `coreLaterale` e
`bodyline` (0): non toccate in questo giro, fuori dallo scope delle 8
skill approvate da Pietro il 2026-09-23.

**Nota su `nextStepFor` e catene multiple nella stessa categoria**
(`lib/models/progress.dart`): quando una categoria contiene più diramazioni
allo stesso livello di prerequisito (es. `v-sit` e `dragon-flag-negativa`,
entrambi sbloccati da `l-sit-completo`), `nextStepFor` propone quello con
`level` più basso tra i due — non un errore, ma una scelta di priorità:
i numeri di `level` dentro una categoria ora ordinano anche tra
diramazioni parallele, non solo dentro una singola catena lineare.

## 16. Legenda del grafo e grado di maturazione per esercizio (2026-09-23)

Decisioni prese con Pietro il 2026-09-23 (dettaglio completo in
`ricerca-fondamenta-redesign.md` del progetto Claude, sezione 8d), poi
implementate lo stesso giorno.

### Legenda del grafo

`GraphScreen` (sezione 14) ha ora un'icona informazioni nella barra
superiore che apre una `DraggableScrollableSheet` con: un pallino
colorato per ciascun `FitnessCategory` (stesso colore usato per i nodi,
`Colors.primaries[category.index % Colors.primaries.length]`), un
pallino per ciascuno dei tre stati (`ExerciseStatus.locked/unlocked/
mastered`, stesso colore del bordo dei nodi), e una spiegazione testuale
del layout (colonne = profondità di prerequisito, frecce = direzione
"prerequisito di"). Nessuna modifica al calcolo del layout o ai dati:
solo lettura degli enum esistenti.

### Grado di maturazione: un segnale continuo, separato dallo stato binario

Fino a oggi il progresso su un esercizio era binario:
`ExerciseStatus.locked/unlocked/mastered` (`lib/models/progress.dart`),
impostato a mano da chi usa l'app. Pietro ha chiesto un segnale più
fine, alimentato dall'uso reale: ogni volta che un esercizio viene
allenato, in base a come è andato, guadagna o perde punti in un "grado
di maturazione" percentuale (0-100%), finché non si è pronti per un
salto di difficoltà.

**Scelta deliberata**: questo grado di maturazione è un asse
*indipendente* da `ExerciseStatus.mastered`, non un rimpiazzo. Portare
un esercizio al 100% di maturazione NON lo marca automaticamente
`mastered` e non cambia da solo la rotazione di `generateSession` —
serve invece a proporre una scelta esplicita a chi si allena (vedi
sotto "Il momento della scelta"). Questo era un requisito esplicito di
Pietro: il sistema deve *chiedere*, non decidere da solo.

**Nuovo enum** (`lib/models/progress.dart`):

```dart
enum ExerciseOutcome { andataBene, cosiCosi, nonAncora }

extension ExerciseOutcomeDelta on ExerciseOutcome {
  double get maturityDelta => switch (this) {
    ExerciseOutcome.andataBene => 25,
    ExerciseOutcome.cosiCosi => 8,
    ExerciseOutcome.nonAncora => -15,
  };
}
```

I tre esiti e i relativi delta sono una prima taratura ragionevole (4
sessioni "andata bene" di fila portano da 0 a 100%; un "non ancora"
pesa più di un "così così" per scoraggiare di correre troppo) — numeri
da rivedere con l'uso reale, non un valore definitivo.

**Nuovo stato in `ProgressController`**: due mappe parallele a quelle
già esistenti per lo stato bloccato/sbloccato/acquisito —
`_maturity: Map<String, double>` (grado 0-100 per id esercizio) e
`_challengeLevel: Map<String, int>` (livello di sfida accumulato per id
esercizio). Nuovi metodi:

- `maturityOf(Exercise)` — grado attuale (0 se mai registrato).
- `recordOutcome(String exerciseId, ExerciseOutcome outcome)` — applica
  `maturityDelta`, clampato a [0, 100]. Chiamato dal recap di fine
  sessione (vedi sotto).
- `hasPendingUpgrade(Exercise)` — true solo se la maturazione è a 100%
  E l'esercizio non è già `mastered` a mano: è il segnale che fa
  scattare la richiesta pre-sessione.
- `challengeLevelOf(Exercise)` — livello di sfida accumulato, usato da
  `generateSession` per allungare la durata (vedi sotto).
- `resolveUpgrade(String exerciseId, {required bool moveToNext})` —
  risolve la richiesta pendente. Se `moveToNext` è true, marca
  l'esercizio `mastered` (si passa al prossimo della catena, la
  rotazione normale se ne occupa da qui). Se è false, incrementa
  `challengeLevelOf` di uno (si resta sullo stesso esercizio ma più
  impegnativo). In entrambi i casi la maturazione torna a 0: il
  ciclo di acquisizione riparte da capo, sia sul nuovo esercizio sia
  sulla versione più difficile dello stesso.

### Il momento della scelta: prima della sessione, non durante

Per rispettare la richiesta di Pietro ("prima di mettere play... mi
viene richiesto se voglio aumentare il numero di ripetizioni/sostituire
con un esercizio più impegnativo"), la richiesta di upgrade non appare
a fine sessione insieme al recap, ma **subito prima** di generare la
sessione successiva: `HomeScreen._startSession` controlla
`hasPendingUpgrade` su tutti gli esercizi sbloccati, e se ce ne sono
mostra un dialogo (`_askUpgradeChoice`) per ciascuno, uno alla volta,
prima di chiamare `generateSession`. Solo dopo aver risolto ogni
richiesta pendente la sessione viene generata e mostrata.

### Effetto sulla sessione generata: livello di sfida → più durata

Il modello attuale di `SessionStep`/`ExerciseStep` è basato sul tempo
(durata per esercizio), non sulle ripetizioni — introdurre un vero
conteggio di ripetizioni sarebbe un cambio di schema più ampio, non
richiesto per ora. Come approssimazione dichiarata, `generateSession`
(`lib/models/session_generator.dart`) allunga la durata base assegnata
a un esercizio di 15 secondi per ogni livello di sfida accumulato
(`Duration(seconds: 15 * progress.challengeLevelOf(next))`, sommati
alla durata di pacing già calcolata). Non è un rimpiazzo del modello a
ripetizioni che si potrà introdurre in futuro, solo un modo per far
sentire l'effetto del livello di sfida da subito.

### Raccolta dell'esito: recap di fine sessione

`SessionScreen` (sezione 9) ora richiede anche un `progress:
ProgressController`. Al termine della sessione, `_SessionComplete`
(schermata statica) è stato sostituito da `_SessionRecap`, che elenca
gli esercizi distinti affrontati nella sessione appena conclusa e
chiede per ciascuno, con tre pulsanti, come è andato
(`ExerciseOutcome`), chiamando `progress.recordOutcome` alla
pressione. Coerente con la preferenza di Pietro ("tutto alla fine con
un recap... domanda rapida è ok") invece che un'interruzione durante
ogni esercizio.

### Nuova schermata "Cosa so fare"

`lib/screens/maturity_screen.dart` (`MaturityScreen`), raggiungibile
dalla home con un'icona dedicata nella barra superiore: elenca TUTTI
gli esercizi del catalogo, raggruppati per categoria e ordinati per
livello — inclusi quelli ancora bloccati, a differenza di
`CategoryScreen` che mostra solo quelli sbloccabili/sbloccati. Per
ogni esercizio mostra il pallino di stato, una barra di progresso con
il grado di maturazione, ed eventuale livello di sfida raggiunto o
segnalazione "pronto per il prossimo passo". Le due schermate sono
complementari: il grafo (sezione 14) risponde a "cosa sblocca cosa",
"Cosa so fare" risponde a "quanto sono solido su quello che ho già
sbloccato".

### Copertura di test

`test/progress_test.dart`: nuovo gruppo con 8 test su `maturityOf`,
`recordOutcome` (esiti positivi/negativi, clamping a [0,100]),
`hasPendingUpgrade` (vero solo a maturazione piena e non già
`mastered` a mano) e `resolveUpgrade` (entrambi i percorsi
`moveToNext: true/false`, accumulo del livello di sfida su più cicli).
`test/session_generator_test.dart`: un test verifica che un livello di
sfida 1 allunghi la durata assegnata di 15s rispetto alla base.

## 17. Rifinitura granularità delle 8 catene (planche, pistol squat, L-sit/dragon flag, crow/elbow lever, HSPU, ponte) (2026-09-23)

Pietro ha chiesto esplicitamente, dopo la prima tranche di nuove skill
(sezione 15), di aggiungere altri step intermedi anche a quelle 8 catene,
non solo a quelle future ("Rivedi anche le 8 appena fatte"). 12 nuovi
esercizi curati a mano aggiunti a `seedExercises`, portando il totale da
52 a 64. Nessuna modifica al modello dati: stesso schema `Exercise`,
stessi enum. Livelli (`Exercise.level`) rinumerati all'interno di ogni
categoria toccata per tenere una progressione leggibile — `level` resta
un valore puramente relativo/di visualizzazione (vedi la docstring della
classe `Exercise`), quindi la rinumerazione non ha effetti sul motore di
sblocco, che si basa solo su `prerequisiteIds`.

**Nuovi step, per catena**:

- **Planche** (`FitnessCategory.spinta`): `planche-lean-avanzata` tra
  `planche-lean` e `planche-tuck` (stessa posizione del lean, più
  inclinata e tenuta più a lungo, senza una forma nuova da imparare);
  `planche-una-gamba` tra `planche-tuck-avanzata` e `planche-straddle`
  (una gamba distesa dalla advanced tuck, passaggio classico prima di
  aprire entrambe le gambe in straddle).
- **Handstand push-up** (`FitnessCategory.spinta`): `pike-pushup-rialzato`
  tra `pike-pushup` e `hspu-negativa` (piedi su un rialzo, avvicina
  gradualmente l'angolo a quello della verticale); `hspu-parziale` tra
  `hspu-negativa` e `hspu-completa` (risalita parziale dalla parte più
  facile del movimento, vicino alla verticale).
- **Pistol squat** (`FitnessCategory.gambe`): `pistol-squat-su-rialzo`
  (box pistol) tra `squat-bulgaro` e `pistol-squat-assistito` (stessa
  meccanica del pistol assistito ma senza mani, sedendosi su un rialzo
  che si abbassa nel tempo); `pistol-squat-parziale` tra
  `pistol-squat-assistito` e `pistol-squat-negativo` (range parziale
  senza supporto, prima della negativa completa).
- **L-sit / dragon flag** (`FitnessCategory.coreFrontale`):
  `hollow-body-hold` come nuovo esercizio base della categoria (prima di
  `l-sit-tuck-hold`, che ora lo richiede come prerequisito) — la tenuta
  di base che serve a quasi tutti gli esercizi della categoria, non
  c'era ancora un passo dedicato solo a quella; `dragon-flag-tenuta-parziale`
  tra `dragon-flag-negativa` e `dragon-flag-ginocchia-piegate` (tenuta
  isometrica a metà percorso, spesso il punto più debole della discesa).
- **Crow/crane pose ed elbow lever** (`FitnessCategory.equilibrio`):
  `crow-pose-su-rialzo` prima di `crow-pose-assistito` (mani su un
  rialzo basso, accorcia la distanza da percorrere in avanti con il
  peso); `elbow-lever-una-gamba` tra `elbow-lever-assistito` ed
  `elbow-lever-completo` (una gamba distesa alla volta, come già fatto
  per `planche-una-gamba`).
- **Ponte/wheel pose** (`FitnessCategory.corePosteriore`):
  `estensione-spalle-a-muro` come nuovo esercizio base della categoria
  (prima di `ponte-spalle`, che ora la richiede come prerequisito) — una
  mobilizzazione di spalle/schiena al muro, non un vero ponte, pensata
  per preparare la mobilità richiesta più avanti nella catena;
  `ponte-testa-mani-vicine` tra `ponte-testa` e `ponte-completo`
  (cammina con le mani più vicine ai piedi, riducendo gradualmente il
  peso portato dalla testa).

**Numerazione dei livelli aggiornata** per le cinque categorie toccate
(`spinta` limitatamente ai rami planche/HSPU, `gambe`, `coreFrontale`,
`equilibrio` limitatamente al ramo crow/elbow lever, `corePosteriore`):
i valori di `level` sono stati rinumerati per intero per restare
contigui e leggibili nella schermata "Cosa so fare" (sezione 16) e nel
grafo (sezione 14), che ordinano/dispongono per livello. Nessun altro
esercizio fuori da queste catene è stato toccato.

## 18. Checkup di maturazione obbligatorio, periodico e in ordine fisso (2026-09-23)

Decisione presa con Pietro il 2026-09-23, subito dopo la rifinitura di
granularità (sezione 17): il sistema di maturazione (sezione 16) da solo
non basta, perché aggiorna la maturità solo degli esercizi che compaiono
in una sessione generata — non ricontrolla mai, di sua iniziativa, se una
skill già acquisita è ancora solida. Pietro ha chiesto due cose precise:
un checkup **obbligatorio e periodico**, e che i suoi esercizi **non
vengano mai eseguiti in ordine sparso**, per non disperdere energie
saltando da una catena all'altra.

Chiarito con Pietro (via domande dirette) prima di implementare:
periodicità basata su un numero di sessioni normali completate (non sul
calendario), vincolo "obbligatorio" realizzato bloccando la prossima
sessione normale finché il checkup non è fatto, ed esecuzione reale degli
esercizi (non solo domande) — ma **nella loro forma minima**, per non
stancare troppo ("nella forma minima, sennò ci si stanca"): il checkup
verifica le basi degli esercizi già acquisiti, non ripete la variante più
impegnativa raggiunta nel tempo.

### Periodicità e vincolo (`lib/models/progress.dart`)

`ProgressController` tiene un contatore `_sessionsSinceCheckup`,
incrementato da `recordSessionCompleted()` a ogni sessione NORMALE
portata a termine (chiamato una sola volta, dal `initState` del recap di
`SessionScreen` quando `isCheckup` è falso). Quando il contatore raggiunge
`ProgressController.checkupIntervalSessions` (valore di partenza: 6,
NON ancora tarato su una prova pratica, stesso spirito delle altre
costanti numeriche di questo file), `isCheckupDue` diventa vero.

`HomeScreen._startSession` controlla `isCheckupDue` PRIMA di generare la
sessione normale richiesta dal tocco su "Inizia sessione": se è dovuto,
genera ed avvia invece una sessione di checkup (`generateCheckupSession`),
e la sessione normale richiesta non parte in quel tocco — occorre toccare
di nuovo "Inizia sessione" una volta chiuso il checkup. Questo è il
meccanismo che rende il checkup "obbligatorio" (non un promemoria
ignorabile): non c'è un modo per avviare una sessione normale mentre un
checkup è dovuto, a parte completarlo. Se non c'è ancora nulla di
acquisito (utente ai primissimi passi), `exercisesForCheckup` è vuoto e il
checkup si chiude da solo senza interrompere nessuno
(`ProgressController.completeCheckup()` chiamato subito).

### Cosa include il checkup, e in che ordine

`ProgressController.exercisesForCheckup` restituisce SOLO gli esercizi
già acquisiti (`isMastered`) — non quelli ancora in costruzione, che sono
già coperti dal recap di fine sessione normale (sezione 16). Ordinati per
`FitnessCategory` (nell'ordine di dichiarazione dell'enum, che raggruppa
schemi di movimento simili: spinta, trazione, core-*, bodyline, gambe,
flessibilità, equilibrio, acrobazie) e poi per `level` crescente — MAI
nell'ordine (sparso) in cui sono stati acquisiti nel tempo. Questo ordine
è deliberatamente DIVERSO da quello di `generateSession`
(`_categoryOrder`, sezione 13), che alterna apposta categorie "hard" e
"soft" per il flow di una sessione vera: nel checkup l'obiettivo opposto
— restare il più possibile sullo stesso schema di movimento prima di
cambiare — è proprio quello che evita di disperdere energie.

`generateCheckupSession` (`lib/models/session_generator.dart`) genera una
`TrainingSession` da questa lista: un `ExerciseStep` per esercizio (mai
ripetuto, a differenza di `generateSession` che può fare più "giri"),
sempre con la durata di BASE di `_durationForPacing` — MAI il bonus per
`challengeLevelOf` che invece `generateSession` applica: e' la "forma
minima" richiesta da Pietro. Un `RecoveryStep` tra un esercizio e il
successivo, come nelle sessioni normali.

### Esito del checkup: più diretto del recap normale

`SessionScreen` accetta ora un flag `isCheckup`. Nel recap di fine
sessione, se `isCheckup` è vero: il titolo diventa "Checkup completato",
la valutazione di OGNI esercizio è obbligatoria per poter tornare alla
home (il pulsante resta nascosto finché non sono stati valutati tutti —
diversamente dal recap normale, dove restava facoltativo), e ogni voto
chiama `ProgressController.recordCheckupOutcome` invece di
`recordOutcome`:

- **Andata bene**: la base regge, `maturityOf` torna al 100%, resta
  acquisito.
- **Così così**: resta acquisito (non si perde la skill), ma `maturityOf`
  scende al 50% — un segnale visibile in "Cosa so fare" (sezione 16) che
  serve un ripasso, senza conseguenze automatiche più dure.
- **Non ancora**: l'esercizio viene tolto da `isMastered` (torna
  `unlocked`, rientra nella rotazione di `generateSession` come un
  esercizio qualsiasi da riallenare) con `maturityOf` a 30% — una
  competenza residua, non si riparte da zero assoluto. Effetto a cascata
  VOLUTO: se altri esercizi avevano questo come prerequisito
  (`Exercise.prerequisiteIds`), tornano `ExerciseStatus.locked` finché non
  viene riacquisito — conseguenza diretta di `isUnlocked`, nessuna logica
  nuova da scrivere per questo.

Al termine del checkup (tutti valutati, o nessun esercizio da valutare),
`ProgressController.completeCheckup()` azzera `sessionsSinceCheckup`.

### Nota su persistenza e abbandono a metà

Come il resto di `ProgressController` (sezione "Persistenza non ancora
implementata" nella docstring della classe), `sessionsSinceCheckup` vive
solo in memoria: si azzera a ogni riavvio dell'app, non solo a checkup
completato — da rivedere quando la persistenza locale (`docs/ROADMAP.md`)
verrà affrontata. Se l'utente abbandona un checkup a metà (tasto indietro
prima di valutare tutto), `completeCheckup()` non viene mai chiamato: al
prossimo tocco su "Inizia sessione" il checkup ripropone semplicemente
tutti gli esercizi acquisiti (comprese le valutazioni già date in quel
tentativo, che restano registrate) — non è stata aggiunta una schermata di
conferma o un blocco della navigazione per impedire l'abbandono, il
vincolo "obbligatorio" agisce solo all'avvio della prossima sessione
normale.

## 19. Obiettivi generali di allenamento (2026-09-23)

Prima di suddividere l'allenamento in tre sessioni settimanali A/B/C da
max 30 minuti (non ancora costruite, vedi `docs/ROADMAP.md`), serve un
posto dove registrare COSA si vuole raggiungere: `lib/models/goals.dart`
(`GoalsController`) e `lib/screens/goals_screen.dart` (`GoalsScreen`,
raggiungibile dall'icona "Obiettivi" nell'AppBar di `HomeScreen`).

Deliberatamente DISACCOPPIATO dalla generazione delle sessioni: impostare
un obiettivo qui non genera ancora nessuna sessione A/B/C, né cambia
`generateSession`/`generateCheckupSession` (`session_generator.dart`).
Serve solo a registrare gli obiettivi; il lavoro di usarli per generare
sessioni mirate resta futuro.

### Due forme di obiettivo

Ispirato al vecchio piano scritto a mano (progetto Claude,
`claude/piano-allenamento.md`), che usava sia obiettivi nominati con
priorità ("loto (priorità 1)", "verticale (priorità 2)") sia enfasi per
gruppo muscolare ("spalle (priorità 1 forza)"):

1. **Pesi muscolo×abilità** (`GoalWeight`: nessuna/bassa/media/alta, per
   coppia `Muscle`×`Ability`): "quanto conta allenare la forza sulle
   spalle". A differenza di `Exercise.scores` (scala 0-3, usata per
   descrivere COSA allena un esercizio) questa scala descrive quanto
   IMPORTA all'utente allenare quella combinazione — due assi distinti
   che si incontrano solo nel calcolo di copertura.
2. **Obiettivi specifici** (`NamedGoal`: nome + priorità intera, 1 =
   massima): traguardi puntuali come "Loto" o "Verticale" che non hanno
   un corrispettivo diretto in una singola coppia muscolo/abilità.
   Nessuna copertura calcolabile per questi: manca ancora un modo di
   collegare un nome libero a una catena di esercizi specifica (idea per
   un lavoro futuro, fuori da questo giro).

### Copertura (`GoalsController.coverageOf`)

Per ogni coppia muscolo/abilità con un peso impostato, la schermata
mostra quanto del catalogo esercizi per quella combinazione è già
acquisito: per ogni esercizio con `scores[muscle][ability] > 0`, il
proprio punteggio conta nel denominatore ("possibile") e nel numeratore
("raggiunto") solo se `ProgressController.isMastered` è vero. Pesare per
lo score (non contare semplicemente "N esercizi su M") evita che un
esercizio marginale (punteggio 1) pesi quanto uno centrale (punteggio 3)
per quella combinazione.

Deliberatamente NON usa `ProgressController.maturityOf`: quel segnale
riparte da 0 ogni volta che si passa al prossimo esercizio della catena
(`resolveUpgrade`, sezione 16) — usarlo per la copertura farebbe
apparire la copertura in calo proprio quando si progredisce, il
contrario dell'intento. `isMastered` invece resta vero finché
l'esercizio non viene esplicitamente smontato dal checkup di
maturazione (sezione 18).

Ritorna `null`, non `0%`, quando nessun esercizio nel catalogo allena
quella combinazione: "non calcolabile" è un'informazione diversa da "0%
coperto", e la UI le distingue (messaggio dedicato invece di una barra a
zero). `overallCoverage` media solo le combinazioni con un peso impostato
E copertura calcolabile, per lo stesso motivo.

### Stato e persistenza

`GoalsController extends ChangeNotifier`, istanziato in `main.dart`
accanto a `ProgressController` e passato a `HomeScreen`/`GoalsScreen`
come parametro esplicito (stesso schema di `ProgressController`, nessun
`Provider`/`InheritedWidget` nel progetto). Stato solo in memoria: non
sopravvive alla chiusura dell'app, stesso caveat già presente per
`ProgressController.sessionsSinceCheckup` — da rivedere quando arriverà
la persistenza locale (`docs/ROADMAP.md`).

## 20. Trazione, core laterale, bodyline: completamento e obiettivi sourced (2026-09-24)

Pietro ha notato — controllando il database esercizi (`lib/models/exercise.dart`) — che tre delle dieci `FitnessCategory` erano di fatto scoperte: **trazione** aveva un solo esercizio orfano (`rematore-fascia`, senza catena), **coreLaterale** e **bodyline** erano completamente vuote, nonostante fossero già definite nel modello. Ha anche chiesto se il criterio di avanzamento tra un esercizio e il successivo fosse basato su una fonte reale o arbitrario, e ha chiesto di renderlo sourced dove possibile.

### Perché queste tre categorie erano scoperte

Non era un imprevisto: il commento sopra `seedExercises` diceva esplicitamente che trazione/coreLaterale/bodyline erano lasciate al futuro import "catalogo" (`tool/import_free_exercise_db.dart`), non alle catene curate a mano. Il vecchio piano scritto a mano avvertiva però proprio di questo rischio — squilibrio spinta/trazione se non si tengono al passo dorsali/bicipiti — quindi Pietro ha chiesto di completarle a mano ORA, prima di passare alle sessioni A/B/C.

### Trazione: catena completa con la fascia elastica (nessun ausilio per sospendersi richiesto fino all'ultimo passo)

Sei esercizi (`superman-wty` → `band-pull-apart` → `rematore-fascia` → `rematore-un-braccio-fascia` → `lat-pulldown-fascia` → `trazione-assistita-fascia`), pensati per essere eseguibili con pavimento + fascia elastica, senza bisogno di una sbarra fino all'ultimissimo passo (che richiede esplicitamente un appiglio per sospendersi, e lo dichiara nei propri `tips` — se non c'è, ci si ferma al passo precedente).

### Core laterale e bodyline: sourced da NIFS — Plank Progression Series

A differenza della catena trazione, per queste due categorie è stata trovata una fonte con **numeri specifici e verificabili**: la [Plank Progression Series del National Institute for Fitness and Sport (NIFS)](https://www.nifs.org/blog/plank-progression-series), un istituto di fitness/ricerca, non un blog SEO generico. Otto esercizi per `bodyline` (plank frontale: ginocchia/avambracci → avambracci → mani → sollevamento gamba → sollevamento braccio → up/down → declinato → ginocchio al petto) e quattro per `coreLaterale` (plank laterale: ginocchio/avambraccio → avambraccio → ginocchio al petto → abduzione gamba), con i tempi di tenuta esatti riportati dalla fonte nel nuovo campo `Exercise.target` di ciascun esercizio.

### Il nuovo campo `Exercise.target`, e un avvertimento onesto sulla qualità dei dati

Aggiunto `final String target` a `Exercise` (`lib/models/exercise.dart`): un obiettivo indicativo di ripetizioni/tenuta, mostrato nell'interfaccia (`CategoryScreen`, `GraphScreen`) come riferimento — **non** un criterio che blocca automaticamente l'avanzamento, che resta il giudizio soggettivo andata bene/così così/non ancora già esistente (sezione 16). Non tutti i valori di `target` hanno la stessa qualità:

- **Sourced con numeri verificabili**: le catene bodyline e core laterale (fonte NIFS, sopra) e la sotto-serie di plank laterali con tempi reali.
- **Stima generica, non da una fonte specifica**: l'intera catena trazione. Motivo: non esiste una fonte autorevole singola con numeri specifici per rematori/pulldown con fascia elastica (il web è dominato da contenuti SEO senza standard riconosciuti) — piuttosto che inventare una precisione che non c'è, il `target` di questi esercizi dice esplicitamente "progressione generica, non da una fonte specifica".

### Il criterio di avanzamento oggi: non basato su ripetizioni, non sourced

Risposta diretta alla domanda di Pietro: **il passaggio da un esercizio al successivo della catena non è mai stato basato su un conteggio di ripetizioni sourced da nessuna fonte**. Il modello non ha mai avuto un concetto di ripetizioni (le sessioni sono a tempo, non a ripetizioni — scelta esplicita, sezione 16); l'avanzamento è sempre stato il giudizio soggettivo andata bene/così così/non ancora, raccolto nel recap di fine sessione. Quello che invece è sempre stato sourced (e resta tale) è **l'ordine** delle catene curate a mano — quale esercizio viene prima di quale — dalle fonti già citate in `ricerca-fondamenta-redesign.md` del progetto Claude (Steven Low — Overcoming Gravity, Bodyweight Training Arena, Titans Grip). Il nuovo campo `target` aggiunge un riferimento numerico ACCANTO a quel giudizio soggettivo (utile per sapere cosa provare a fare durante l'esercizio), non lo sostituisce.

**Tentativo fatto e fallito** (2026-09-24): si è provato a recuperare i numeri esatti delle tabelle OG2 di Steven Low (già citate per l'ordine delle catene verticale/planche/HSPU) per dare anche a QUELLE catene un `target` sourced con la stessa fonte. Non riuscito da questo ambiente: il PDF (`OG2ChartsPrint.pdf`) non ha testo estraibile (è basato su immagini) e il download diretto è bloccato dal proxy di rete dell'ambiente cloud — stesso tipo di limite di rete già incontrato per l'import di free-exercise-db (sezione 3 di `ricerca-fondamenta-redesign.md`). Le 64 catene esistenti (verticale, planche, HSPU, pistol squat, L-sit/dragon flag, crow/elbow lever, ponte, loto/spaccate, acrobazie) restano quindi **senza** `target` per ora: aggiungerlo richiederebbe che Pietro stesso consulti la tabella (ha già il PDF/libro) e detti i numeri, oppure un ambiente con accesso di rete meno ristretto.

### Test

`test/exercise_data_test.dart` (nuovo): valida strutturalmente `seedExercises` (nessun id duplicato, ogni prerequisito punta a un esercizio esistente, nessun esercizio prerequisito di sé stesso, ogni `FitnessCategory` ha almeno un esercizio) — prima questi controlli venivano fatti a mano con uno script Python ad ogni modifica del database; ora sono una verifica permanente via `flutter test`, coerente con la richiesta di documentazione/verifiche rigorose e portabili.

## 21. Numeri sourced da Convict Conditioning e OG2 per 13 esercizi esistenti (2026-09-26)

Pietro ha procurato lui stesso i due materiali richiesti alla fine della sezione 20 — *Convict Conditioning* (Paul Wade) in epub e `OG2ChartsPrint.pdf` (Steven Low) — allegandoli in chat. Un file allegato dall'utente bypassa sia il blocco di rete sul dominio sia il problema del PDF senza testo estraibile che avevano fermato il tentativo precedente: le pagine sono immagini leggibili direttamente (visione), non testo da estrarre.

### Cosa è stato effettivamente letto

Da *Convict Conditioning* sono state lette le sei "Progression Standards Chart" dei Big Six (una tabella riassuntiva a fine di ciascuna delle sei serie, con pagine del libro e la ripetizione/tenuta "work up to" per passare al passo successivo): Pushup Series (p. 66-67), Squat Series (p. 104-105), Pullup Series (p. 142-143), Leg Raise Series (p. 176-177), Bridge Series (p. 214-215), Handstand Pushup Series (p. 250-251). Da `OG2ChartsPrint.pdf` sono state riviste le tabelle di Handstand/HSPU (p. 30), Pulling/Pushing chart con planche e dip (p. 31-32) e la Miscellaneous chart con pistol squat ed elbow lever (p. 33): queste ultime riportano nomi ed ordine dei passi con riferimenti di pagina del libro, ma **non tempi/ripetizioni numerici diretti** nella tabella stessa (quei numeri sono nel testo delle singole pagine, non riprodotto nel PDF delle sole tabelle) — quindi da OG2 non è stato possibile estrarre nessun nuovo `target` numerico, solo confermare l'ordine già usato.

### Dove i movimenti coincidono abbastanza da poter citare un numero

Le tabelle di Convict Conditioning descrivono progressioni pensate per essere eseguite a corpo libero puro (spesso con una sbarra, per i pull-up). Il campo `target` è stato aggiornato **solo** dove il movimento della tabella corrisponde abbastanza da vicino a un esercizio già presente nel nostro catalogo, evitando di forzare un numero su un movimento troppo diverso (lo stesso principio di onestà della sezione 20):

- **Pistol squat (gambe)**: `pistol-squat-assistito` ← "Assisted One-Leg Squats" (passo 9, 2×20 per gamba); `pistol-squat-parziale` ← "1/2 One-Leg Squats" (passo 8, 2×20); `pistol-squat-completo` ← "One-Leg Squats" (Master, passo 10: standard 2×20, eccellenza "ultimate" 2×50). `squat-bulgaro`, `pistol-squat-su-rialzo` e `pistol-squat-negativo` **non** hanno un corrispettivo diretto nella tabella CC (che non usa un rialzo né isola le negative) — restano senza `target`.
- **Handstand push-up (spinta)**: `hspu-parziale` ← "Half Handstand Push-ups" (passo 4, 2×20); `hspu-completa` ← "Handstand Push-ups" (passo 5, 2×15). `hspu-negativa` non ha un passo CC dedicato — resta senza `target`.
- **Verticale (equilibrio)**: `verticale-al-muro` ← "Wall Handstands" (passo 3 della serie Handstand Push-up, tenuta fino a 2 minuti). `verticale-wall-walk`, `verticale-shoulder-taps`, `verticale-kick-up-al-muro` e `verticale-libera` non hanno un passo CC corrispondente (wall walk/shoulder taps non esistono in CC; per la verticale libera non è stata trovata nessuna fonte con un tempo di tenuta specifico) — restano senza `target`.
- **Crow pose (equilibrio)**: `crow-pose-completo` ← "Crow Stands" (passo 2 della serie Handstand Push-up, tenuta fino a 1 minuto) — corrispondenza diretta, stesso nome ed stessa posizione.
- **Ponte (core posteriore)**: la serie Bridge di CC corrisponde molto da vicino alla nostra catena, passo per passo: `ponte-spalle` ← "Short Bridges" (passo 1, 3×50); `ponte-testa` ← "Head Bridges" (passo 4, 2×25); `ponte-testa-mani-vicine` ← "Half Bridges" (passo 5, 2×20); `ponte-completo` ← "Full Bridges" (passo 6, 2×15); `ponte-a-muro` ← "Wall Walking Bridges" discesa/risalita (passi 7-8, 2×10 / 2×8); `ponte-avanzato` ← "Closing Bridges" (passo 9, 2×6), con l'eccellenza "Stand-to-Stand Bridge" (Master, passo 10, 2×10-30) citata come riferimento ulteriore. `estensione-spalle-a-muro` è mobilità preparatoria, non presente in CC — resta senza `target`.

### Cosa è stato deliberatamente NON forzato

- **Trazione**: la serie Pullup di CC (Vertical Pulls → ... → One-Arm Pull-ups) presuppone una sbarra per tutta la progressione, mentre la nostra catena usa la fascia elastica proprio per non richiederne una fino all'ultimo passo. I movimenti e il tipo di resistenza sono troppo diversi (banda elastica variabile vs. corpo libero puro) per citare onestamente i numeri CC come target dei nostri esercizi — resta la stima generica della sezione 20, non aggiornata.
- **L-sit / dragon flag (core frontale)**: la serie Leg Raise di CC è interamente dinamica (ripetizioni di sollevamento gambe, da terra o appesi), mentre L-sit/dragon flag nel nostro catalogo sono tenute isometriche: modalità di sforzo troppo diversa (ripetizioni contro tenuta) per applicare gli stessi numeri — restano senza `target`.
- **Planche ed elbow lever**: le tabelle OG2 lette (p. 31-33) riportano solo nomi e pagine del libro per queste catene, senza numeri di tenuta nella tabella stessa — nessun dato numerico disponibile da quanto letto finora.

### Bilancio

13 esercizi su 81 hanno ora un `target` sourced da Convict Conditioning (in aggiunta ai 12 già sourced da NIFS nella sezione 20): pistol squat (3), HSPU (2), verticale (1), crow pose (1), ponte (6). Gli altri restano o senza `target`, o con la stima generica dichiarata come tale — mai un numero presentato come sourced quando non lo è.

## 22. Persistenza locale di progressi e obiettivi (2026-10-06)

Primo dei due blocchi che la sezione 8g (`claude/ricerca-fondamenta-redesign.md` del progetto Claude) aveva identificato come prerequisito per le sessioni A/B/C: fino ad ora `ProgressController` e `GoalsController` vivevano solo in memoria e si azzeravano a ogni riavvio dell'app — ogni esercizio acquisito, ogni grado di maturazione, ogni obiettivo impostato, perso alla chiusura. Pietro aveva confermato di voler iniziare da qui tra i due prerequisiti rimasti (persistenza e algoritmo di selezione pesata).

### Scelta: `shared_preferences`, non sqflite/drift

Considerato e scartato un database relazionale vero (sqflite/drift, menzionati nelle note sparse per questo punto della roadmap): lo stato da salvare è modesto e senza relazioni da interrogare — un insieme di id acquisiti, due mappe id→numero (maturazione, livello di sfida), un contatore, una manciata di pesi muscolo×abilità e una lista di obiettivi con nome. `shared_preferences` (storage nativo chiave/valore della piattaforma) copre questo caso senza lo schema/le migrazioni che un database relazionale richiederebbe per così poco, restando comunque un pacchetto Flutter standard e ben supportato, non una scorciatoia fragile.

### Design: i controller restano puri, la persistenza entra solo da `main.dart`

Coerente con il pattern già in uso in tutto il progetto (controller come pure function of input, nessun `Provider`/`InheritedWidget`, vedi introduzione del file): né `ProgressController` né `GoalsController` sanno nulla di `shared_preferences`. Ciascuno espone solo:

- `toJson()`: lo stato corrente come `Map<String, dynamic>` codificabile direttamente con `jsonEncode`.
- un factory `fromJson(Map<String, dynamic> json)`: ricostruisce il controller da quella stessa forma — tollerante verso una `Map` vuota (primo avvio) o parzialmente incompatibile (chiavi mancanti, enum non più esistenti in una versione futura del modello): ogni campo non riconosciuto torna al proprio default invece di far fallire l'avvio dell'app. Per `GoalsController` questo significa anche ignorare silenziosamente una chiave `Muscle`/`Ability`/`GoalWeight` salvata che non corrisponde più a nessun valore dell'enum (helper `_enumByName`, visto che Dart non offre un `Enum.values.byNameOrNull`).

La nuova classe `LocalStore` (`lib/services/local_store.dart`) è l'unico punto che importa `shared_preferences`: prende/restituisce `Map<String, dynamic>` già pronte, senza sapere nulla della forma interna di `Exercise`/`Ability`/`Muscle` — tiene `lib/models/` libero da dipendenze di persistenza. Stessa tolleranza all'errore sul lato lettura: un valore salvato corrotto o illeggibile (`FormatException`, o non un oggetto JSON) torna una `Map` vuota invece di far crashare l'app all'avvio.

`main.dart` è il solo punto di collegamento: diventato `Future<void> main() async`, chiama `LocalStore.open()`, ricostruisce i due controller da quanto salvato, poi registra un listener su ciascuno (`controller.addListener(...)`) che scrive subito lo stato aggiornato a ogni `notifyListeners()` — persistenza "a ogni cambiamento", non su un timer o alla chiusura dell'app (più semplice, e una scrittura di una stringa JSON modesta ha un costo trascurabile anche a ogni interazione).

### Cosa NON è ancora incluso

- **Nessuna versione/migrazione dello schema JSON**: le chiavi (`progress_v1`, `goals_v1`) hanno già un suffisso di versione per permetterne una in futuro, ma oggi un cambiamento incompatibile del formato significherebbe semplicemente perdere i dati vecchi (tornano ai default) — accettabile per un'app ancora in sviluppo privato, da rivedere prima di un eventuale rilascio pubblico (sezione 3/`ricerca-fondamenta-redesign.md`).
- **Nessuno storico "obiettivi raggiunti nel tempo"**: era stato esplicitamente rimandato nella sezione 20 proprio perché la persistenza non esisteva ancora. Resta rimandato: questa sezione aggiunge solo la persistenza dello stato ATTUALE (chi è acquisito, i pesi correnti), non un log di eventi passati — una funzionalità diversa, da valutare a parte ora che la base per farla esiste.
- **Sincronizzazione Google Drive/Sheets** (punto 4 della sezione 5 di `ricerca-fondamenta-redesign.md`): resta un ponte separato e ancora da fare, la persistenza locale di questa sezione è solo sul dispositivo.

### Test

`test/persistence_test.dart` (nuovo): verifica `toJson`/`fromJson` di entrambi i controller come trasformazioni dati pure (nessuna dipendenza da `shared_preferences`, che userebbe plugin nativi non disponibili in `flutter test` senza un mock) — round-trip con stato vuoto, round-trip con stato popolato, e tolleranza a JSON incompleto/con chiavi enum non riconosciute.

### Non verificato in questa sessione

Come per le modifiche precedenti fatte da qui: l'ambiente cloud di Claude non ha un Flutter/Dart reale a disposizione (stessa limitazione già documentata), quindi questa modifica è stata verificata solo staticamente (bilanciamento di parentesi/graffe, coerenza dei tipi a lettura) e non con un `flutter pub get && flutter test` reale. Pietro dovrebbe lanciarlo lui stesso prima di affidarsi a questa persistenza — in particolare per `shared_preferences`, nuova dipendenza mai scaricata prima in questo progetto.

## 23. Checkup misurato in respiri, con tetto massimo e rotazione (2026-10-07)

Pietro ha chiesto che anche il checkup di maturazione (sezione 18) sia "un workout misurato in respiri, che sta max in 15 minuti e che si aggiorna" — a differenza della logica di innesco/valutazione del checkup (ogni `checkupIntervalSessions` sessioni, esito a tre vie andata bene/così così/non ancora), che resta esattamente com'era e non è stata toccata qui.

### Cosa c'era già, e cosa mancava

Il checkup usava già il motore di sessione guidata a respiro sincronizzato (sezione 9) — non è una lista/checklist separata, è una `TrainingSession` come quella normale, con gli stessi toni/voce/conteggio. Quello che mancava era un **tetto alla sua durata**: `generateCheckupSession` includeva TUTTI gli esercizi acquisiti senza limite, quindi un checkup sarebbe cresciuto senza controllo man mano che Pietro acquisisce più esercizi nel tempo — l'opposto di "sta max in 15 minuti".

### Misurato in respiri

La durata di ogni esercizio nel checkup (`_checkupDurationFor` in `lib/models/session_generator.dart`) è ora espressa come un numero di atti respiratori (20 "hard"/2s, 15 "soft"/4s) moltiplicato per la durata di un atto respiratorio di quel `BreathPacing` (`breathing.dart`), non come un numero di secondi scritto a mano. Risultato numerico identico a prima (40s/60s): non cambia quanto dura un esercizio, cambia l'unità in cui è definito — se in futuro si cambiasse il pacing del respiro (come già successo una volta, sezione 9.1, 5s→4s), la durata del checkup lo seguirebbe automaticamente invece di restare scollegata.

### Tetto massimo di 15 minuti, e cosa succede quando non basta

`generateCheckupSession` accetta ora un parametro `maxDuration` (default `checkupMaxDuration` = 15 minuti): scorre gli esercizi acquisiti nell'ordine fisso di sempre (categoria poi livello, MAI mescolato — stessa richiesta di Pietro della sezione 18) e si ferma appena il prossimo esercizio (più il recupero che lo precede) farebbe superare il tetto. Il primo esercizio è sempre incluso comunque, anche se da solo supererebbe il tetto — altrimenti un singolo esercizio molto più lungo del tetto produrrebbe un checkup vuoto, peggio che superare il limite di poco.

### "Si aggiorna": rotazione tra un checkup e il successivo

Quando il tetto massimo lascia fuori alcuni esercizi, non sono persi: il checkup SUCCESSIVO riparte esattamente da dove si era fermato quello precedente, invece di ripartire sempre dall'inizio (che lascerebbe per sempre fuori rotazione gli esercizi più avanti nell'ordine, se il numero di esercizi acquisiti continua a crescere). Implementato in `ProgressController`:

- `exercisesForCheckupRotated(allExercises)`: stessa lista ordinata di `exercisesForCheckup`, ma "girata" a partire da un id memorizzato (`_checkupResumeFromId`, persistito come le altre chiavi di sezione 22) invece che sempre dall'inizio. L'ordine RELATIVO non cambia mai — si gira solo il punto di partenza, mai un vero mescolamento.
- `recordCheckupRoundCovered(covered, allExercises)`: da chiamare a fine checkup (in `SessionScreen`, insieme a `completeCheckup()`) con gli esercizi davvero mostrati in quel giro. Se ne sono rimasti fuori, memorizza da dove ripartire; se il giro li ha ricontrollati tutti, azzera il punto di ripartenza (torna all'ordine canonico dall'inizio, caso normale quando il checkup è abbastanza piccolo da entrare sempre nel tetto).

Caso comune (poche decine di esercizi acquisiti, come oggi): il checkup intero entra comodamente in 15 minuti, quindi questa rotazione non si attiva mai — il comportamento visibile a Pietro oggi non cambia. Il meccanismo serve per quando il catalogo acquisito crescerà abbastanza da non entrarci più in un colpo.

### Cosa NON è cambiato

Innesco del checkup (`isCheckupDue`, ogni `checkupIntervalSessions` sessioni normali), valutazione a tre vie (`recordCheckupOutcome`), ordine canonico (`exercisesForCheckup`, categoria poi livello) e il fatto che il checkup usi sempre la durata di BASE (mai il bonus di `challengeLevelOf`, sezione 16) restano esattamente come la sezione 18 li descrive.

### Test

`test/progress_test.dart`: rotazione senza giro precedente (identica a `exercisesForCheckup`), rotazione dopo un giro parziale, nessun effetto con `covered` vuoto. `test/session_generator_test.dart`: rispetto del tetto massimo, inclusione garantita di almeno il primo esercizio anche se da solo lo supera, uso dell'ordine ruotato invece di quello sempre canonico.

### Non verificato in questa sessione

Stessa limitazione delle sezioni precedenti: nessun Flutter/Dart reale nell'ambiente cloud di Claude, solo verifica statica. Pietro dovrebbe lanciare `flutter test` prima di affidarsi a questa modifica, in particolare per la nuova chiave persistita `checkupResumeFromId` (compatibile con i salvataggi esistenti: un `fromJson` senza questa chiave la tratta come assente, cioè "nessuna rotazione in corso").

## 24. Storico sessioni e streak di aderenza (2026-11-27)

Pietro ha chiesto cosa suggerire per rendere l'app più usabile "volentieri, facilmente e frequentemente" (non un ticket su un singolo meccanismo come le sezioni precedenti). Prima di proporre nuove feature, un fatto emerso controllando lo stato del repo: i commit della sezione 22/23 (persistenza, checkup a respiro) non erano ancora stati pushati da Pietro a GitHub a quasi due mesi di distanza — quindi probabilmente mai arrivati su un build installabile sul telefono. Osservazione: senza la persistenza della sezione 22 davvero in mano, ogni riapertura dell'app dimenticherebbe i progressi, il che da solo basta a spiegare poca voglia di riaprirla spesso — nessuna feature di "engagement" aggiunta sopra una base che dimentica tutto avrebbe aiutato. Primo suggerimento dato a Pietro, non implementabile da qui (serve il suo terminale/Codespace): pushare quei due commit e arrivare a un APK installato davvero sul telefono prima di valutare il resto.

Tra le altre leve proposte (ridurre l'attrito per iniziare una sessione, sessioni più corte per i giorni pieni, il flow estetico già esplorato in sezione precedente ma non ancora validato da Pietro), questa sezione implementa quella con il rapporto sforzo/beneficio migliore e nessuna dipendenza da altre decisioni ancora aperte: **rendere visibile l'aderenza nel tempo**, dato che oggi `ProgressController` tiene lo stato ATTUALE (chi è acquisito, maturazione) ma nessuno storico di QUANDO ci si è allenati — esattamente il buco lasciato esplicitamente aperto dalla sezione 22 ("Nessuno storico 'obiettivi raggiunti nel tempo'").

### Cosa è stato aggiunto

`SessionHistoryEntry` (`lib/models/progress.dart`): una voce minima per sessione completata — `completedAt`, `duration`, `isCheckup`. Deliberatamente senza elenco esercizi: questo storico serve per motivazione/aderenza ("l'ho fatto o no, quanto ci ho messo"), non è un registro da analizzare esercizio per esercizio (quello resta in `maturityOf`/`masteredExerciseIds`, un dato diverso con uno scopo diverso).

`ProgressController` guadagna:

- `recordSessionInHistory({duration, isCheckup, now})`: da chiamare una sola volta a sessione VERAMENTE conclusa. `now` iniettabile per i test, default l'istante corrente. Lo storico è cappato a 365 voci (`_maxHistoryEntries`), scartando le più vecchie — oltre un anno di dati quotidiani non aggiunge nulla a streak/riepilogo settimanale ma farebbe crescere senza limite la stringa JSON salvata da `LocalStore` (sezione 22).
- `currentStreakDays({today})`: giorni di fila, fino a oggi incluso, con almeno una sessione (normale o checkup). Deliberatamente generoso ("non rompere la catena" in stile Duolingo): se oggi non si è ancora fatto nulla ma ieri sì, lo streak NON si azzera finché non passa anche oggi senza sessioni — altrimenti aprire l'app la mattina prima di allenarsi mostrerebbe uno streak già a zero, scoraggiante e ingiusto visto che la giornata non è ancora finita. Si azzera solo quando manca più di un giorno dall'ultima sessione registrata.
- `sessionsInLastDays(days, {now})` e `totalSessionsCompleted`: conteggi semplici per un riepilogo tipo "N sessioni questa settimana".

`SessionScreen` chiama `recordSessionInHistory` in due punti, speculari a dove già si registrava il completamento (sezione 18/23): per una sessione normale, in `_SessionRecapState.initState` insieme a `recordSessionCompleted()`; per un checkup, in `_rate` quando `_allRated` diventa vero, insieme a `completeCheckup()`/`recordCheckupRoundCovered()`. Un checkup vuoto (nessun esercizio ancora acquisito da ricontrollare) non registra nulla nello storico: non è stata fatta nessuna sessione vera.

`HomeScreen` mostra un piccolo riepilogo (`_AdherenceSummary`) in cima alla lista categorie: 🔥 "N giorni di fila" (solo se > 0) e "N sessioni questa settimana". Nascosto del tutto al primo avvio (nessuna sessione ancora fatta) — uno streak a zero non motiva nessuno, è solo rumore. Volutamente minimale, coerente con lo stile essenziale del resto dell'app (nessun badge/confetti/notifica push in questa sezione).

### Cosa NON è incluso

- **Nessuna notifica/promemoria**: proposto a Pietro come leva separata, non ancora implementato né richiesto esplicitamente.
- **Nessuna sessione "breve" per i giorni pieni**: la sessione normale resta quella di sempre (sezione 9/13); un'eventuale variante più corta resta un'idea separata da sezione 23 (lì applicata solo al checkup).
- **Nessuna vista calendario/storico dettagliato**: solo i due numeri aggregati in home. Un'eventuale schermata "storico sessioni" più ricca (lista/calendario) resta un passo successivo possibile, ora che il dato esiste (`ProgressController.history`).
- **Il flow estetico esplorato in `claude/flow-classi-equivalenza-esercizi.md`** resta non integrato: Pietro ha chiesto esplicitamente di validarlo prima (vedi messaggio relativo).

### Test

`test/progress_test.dart` (nuovo gruppo "storico sessioni e streak"): stato vuoto a zero, `recordSessionInHistory` aggiunge una voce e notifica, streak su giorni consecutivi, streak che resta vivo se manca solo oggi, streak che si azzera con un buco di più di un giorno, più sessioni nello stesso giorno contano come un solo giorno di streak, `sessionsInLastDays` rispetta la finestra richiesta, cap a 365 voci con scarto delle più vecchie. `test/persistence_test.dart`: round-trip con storico popolato, tolleranza a voci di storico corrotte/malformate (data non valida, non una mappa, `null`) che vengono scartate silenziosamente invece di far fallire la ricostruzione.

### Non verificato in questa sessione

Stessa limitazione delle sezioni precedenti: nessun Flutter/Dart reale nell'ambiente cloud di Claude, solo verifica statica. La nuova chiave persistita `history` è compatibile con i salvataggi esistenti (un `fromJson` senza questa chiave la tratta come lista vuota). Vale più che mai per questa sessione la raccomandazione di sezione 22/23: pushare e lanciare `flutter test` per davvero prima di affidarsi a questa modifica — è anche il prerequisito pratico perché questa stessa feature (vedere lo streak crescere) possa fare la differenza che dovrebbe fare.

## 25. Sessione breve per i giorni pieni (2026-11-27)

Seconda leva di aderenza tra quelle proposte a Pietro insieme a quella di sezione 24 (storico/streak), lasciata esplicitamente fuori da quella sezione ("Nessuna sessione 'breve' per i giorni pieni"). Idea semplice: meglio una sessione corta fatta che una da 20 minuti saltata — stessa logica già applicata al checkup in sezione 23, qui estesa alla sessione normale.

### Cosa è stato aggiunto

`quickSessionTargetDuration` (`lib/models/session_generator.dart`, 8 minuti): non un algoritmo diverso da `generateSession` — stesso scorrimento di categorie, stessa logica di sblocco (`ProgressController.nextStepFor`), solo un `targetDuration` più basso passato insieme a `maxRounds: 1` (un solo giro, niente "secondo set" degli stessi esercizi come farebbe la sessione normale se il tempo lo permettesse).

`HomeScreen._startSession` guadagna un parametro `quick` (default `false`): quando vero, usa `quickSessionTargetDuration`/`maxRounds: 1`/nome "Sessione breve" al posto dei valori di default. Il checkup di maturazione, quando dovuto, ha comunque la precedenza anche per la scorciatoia breve — è già di per sé capato a 15 minuti (sezione 23), non ha senso un terzo livello di "breve del breve".

In home, un nuovo pulsante (`_QuickSessionButton`, un `OutlinedButton` sotto il riepilogo di sezione 24) — "Sessione breve (8 min) per i giorni pieni" — chiama `_startSession(context, quick: true)`. Sempre visibile, anche al primo avvio (a differenza dello streak non ha bisogno di storico per avere senso): il pulsante grande "Inizia sessione" resta l'azione principale, questo è un'alternativa a bassa pressione per chi oggi ha poco tempo, non un secondo invito concorrente.

### Cosa NON è incluso

- **Nessun hard cap di durata**: a differenza di `generateCheckupSession` (sezione 23), `generateSession` non si ferma *dentro* un giro se l'aggiunta di un esercizio sforerebbe il target — si ferma solo tra un giro e l'altro. Con `maxRounds: 1` questo significa che una sessione breve può superare leggermente gli 8 minuti se ci sono molte categorie sbloccate; non è stato ritenuto un problema (la variabilità è piccola, un paio di esercizi al massimo), ma è una differenza voluta da sezione 23 da tenere a mente se in futuro servisse un tetto rigido anche qui.
- **Nessuna scelta esplicita di durata** (slider, preset multipli): solo "normale" o "breve", per non aggiungere una decisione in più proprio nel momento in cui l'obiettivo è ridurre l'attrito.

### Test

`test/session_generator_test.dart` (nuovo gruppo "sessione breve"): con `maxRounds: 1` si ferma dopo un solo giro anche se resterebbe tempo nel target; la sessione breve risulta sempre più corta di una sessione normale generata dagli stessi dati.

### Non verificato in questa sessione

Stessa limitazione delle sezioni precedenti: nessun Flutter/Dart reale nell'ambiente cloud di Claude, solo verifica statica. Nessuna persistenza coinvolta (nessuna nuova chiave salvata): questa modifica tocca solo generazione della sessione e UI, non `ProgressController.toJson`/`fromJson`.

## 26. Storico sessioni, vista dettagliata (2026-11-27)

Terzo passo della stessa conversazione di sezioni 24/25 ("cosa rende tutto più usabile volentieri/facilmente/frequentemente"): sezione 24 aveva lasciato esplicitamente aperta "nessuna vista calendario/storico dettagliato", limitandosi in home a due numeri aggregati. Questa sezione aggiunge quella vista, ora che Pietro ha confermato di aver pushato e di avere i commit precedenti su GitHub.

### Cosa è stato aggiunto

`HistoryScreen` (`lib/screens/history_screen.dart`), raggiungibile da una nuova icona "Storico sessioni" nell'AppBar della home e toccando `_AdherenceSummary` stesso (il riepilogo giorni-di-fila/sessioni-settimana diventa un pulsante verso questa schermata, con una piccola freccia `>` a indicarlo). Nessuno stato nuovo: legge solo `ProgressController.history`, già persistito da sezione 22/24 -- nessuna chiave nuova da salvare.

Due parti:

- **Griglia "stile contributi"** (`_ActivityGrid`): un quadratino per ciascuno degli ultimi 35 giorni (5 righe x 7 colonne), colorato se quel giorno ha almeno una sessione (normale o checkup) in `history`, spento altrimenti. Stesso concetto di "giorno praticato" di `currentStreakDays`, solo esteso su più giorni invece che ridotto a un unico numero: rende visibile *dove* sono i buchi, non solo *quanti* giorni di fila ci sono adesso.
- **Elenco sessioni** (`_HistoryRow`): ogni voce di `history`, più recenti per prime, con data, tipo (sessione/checkup) e durata in minuti.

### Cosa NON è incluso

- **Nessuna interazione sulla griglia** (tap su un giorno per vedere il dettaglio, filtri per periodo): solo visualizzazione passiva.
- **Nessun confronto settimana-su-settimana o grafico di tendenza**: resta una vista descrittiva di "cosa è successo", non un'analisi.
- **Nessun test dedicato**: `HistoryScreen` è uno StatelessWidget puro di presentazione (nessuna logica propria oltre a leggere `ProgressController.history` e colorare celle), stesso principio per cui `MaturityScreen`/`GoalsScreen`/`GraphScreen` non hanno test widget dedicati in questo progetto -- la logica testata è quella di `ProgressController` (sezione 24), non la sua resa a schermo.

### Non verificato in questa sessione

Stessa limitazione delle sezioni precedenti: nessun Flutter/Dart reale nell'ambiente cloud di Claude, solo verifica statica. `lib/main.dart` ha `useMaterial3: true`, quindi `colorScheme.surfaceContainerHighest` (usato per le celle vuote della griglia) dovrebbe risolversi correttamente -- comunque da controllare a vista una volta lanciata l'app.

## 27. App separata per il test iniziale, con omino in 3D (2026-12-22, branch `test-iniziale`)

Pietro ha chiesto un branch con un'app che serva **solo** al test iniziale,
con un omino in 3D che si esercita insieme a lui e la descrizione degli
esercizi, prendendo il materiale da uffh, tai chi e yoga. Vive in
`test-iniziale/`; il codice Flutter non e' stato toccato.

**Perche' una pagina web e non una schermata Flutter.** Il 3D in Flutter 3.24
richiederebbe un motore esterno. Una pagina statica con three.js si apre
subito dal telefono, senza APK. Le due parti si parlano con gli id di
`exercise.dart` e con il JSON di `ProgressController`.

**L'omino: decisione cambiata.** Il vecchio Artifact aveva scartato ogni
omino perche' «mai comprensibile» (`docs/app-allenamento-stato.md`). Qui torna
su richiesta esplicita, con un metodo diverso: volumi e ombre invece di linee,
mani e piedi fissati a terra e articolazioni calcolate (cinematica inversa),
ossa di lunghezza costante, vista che si gira col dito. Il testo resta: ogni
prova ha partenza, movimento, respiro, attenzione e quando fermarsi.

**Contenuto: 21 prove nel percorso, 32 in tutto.**
- Corpo libero, 11: tutte e 10 le categorie, con gradini piu' facili e piu'
  difficili proposti in base all'esito.
- Tai chi, 5, dalla repo `taichi` e da `taichi-piano-giornaliero.md`:
  equilibrio monopodalico a occhi aperti e chiusi (la baseline prevista dal
  piano), Zhan Zhuang, camminata, primo pezzo del Baduanjin.
- Yoga, 5, da `anukalana-yoga-fondamenta.md`: respiro, onda vertebrale, saluto
  al sole breve, Guerriero II, piegamento in avanti da seduto.

**Soglie.** Servono a proporre un esito, che resta modificabile. Vengono da
NIFS (plank), dal piano A/B/C (hollow, loto, verticale) e dalla repo `taichi`
(Zhan Zhuang). Le altre sono **proposte di Claude, non da una fonte**: in
`prove.js` hanno `fonte: 'proposta'` e l'app lo scrive. Da tarare.

**Dal test ai progressi.** «Andata bene» rende acquisito l'esercizio e tutti i
suoi prerequisiti, con maturazione 100. «Cosi' cosi'» non acquisisce e da'
maturazione 50. «Non ancora» non acquisisce, nemmeno se un gradino piu'
difficile lo implicherebbe. I prerequisiti sono dedotti, non provati.

**Limiti noti.**
- L'omino mostra bear e crab, non il kick-through che li collega.
- Tai chi e yoga non entrano in `progress_v1`: uffh non ha categorie per loro.
- L'importazione di `progress_v1` in uffh non esiste ancora.
- Le pose sono state controllate con uno script e guardandole una a una da
  Claude, non da un insegnante.
- Provata in Chrome senza schermo; voce e toni non ascoltati su un telefono.

**Pubblicazione.** GitHub Pages di questa repo pubblica un sito solo, da
`main`: farlo da questo branch avrebbe sostituito l'anteprima di uffh. La
copia online e' quindi un artifact privato di claude.ai.

## 28. Test iniziale, secondo giro: scale, dosi e un corpo con giunture vere (2026-12-23, branch `test-iniziale`)

Pietro ha fatto 13 prove il 22-23/12 e ha chiesto due cose: ripartire dando
per scontato cio' che e' andato bene e provando un po' piu' in la', per
dosare poi le sessioni; e un omino molto piu' preciso nelle giunture.

### Risultati del primo giro
Bene: plank 62 s (non allo sfinimento), plank con gamba 60 s, piegamenti 10
(affaticato), pike 10 (ne aveva ancora), superman 12, hollow 33 s, plank
laterale 50+50 s, ponte da spalle 30, bulgaro 10+10, 90/90, mezzo loto attivo
60+60 s, affondo. Non ancora: tuck hold (1 s; circa 5 s sui pugni a gambe mezze
distese). Non provati: wall walk e tutto cio' che lo seguiva.

### Scale
`SCALE` in `prove.js` ordina le prove dal facile al difficile. L'app propone
sempre il gradino sopra l'ultimo riuscito e chiude la scala quando un gradino
non regge. Con i risultati qui sopra ne restano 23: 13 di corpo libero, 5 di
tai chi, 5 di yoga. `compressione-piedi-leggeri` e' una prova nuova, fuori dal
catalogo uffh: il salto da hollow a tuck hold era troppo grande.

### Dosi
Dopo ogni prova si chiede «Quanto ne avevi ancora?». Dose di partenza = 3 serie
al 60% del massimo stimato (valore + riserva). Il 60% e i coefficienti della
riserva sono **proposte di Claude**, da tarare sulle prime settimane. Senza
riserva dichiarata si assume zero, quindi la dose e' prudente.

### Il corpo
Mesh umana di MakeHuman (CC0), vestita e pesata da
`strumenti/costruisci-corpo.py`; circa 20.000 vertici, 800 KB.

### Le giunture (`corpo-mobile.js`)
- Ginocchio e gomito: cerniere. La tibia ruota solo a ginocchio piegato.
- Caviglia: flette, estende, inclina poco; non ruota. Il ginocchio segue la
  punta del piede perche' la rotazione viene dall'anca.
- Tallone che si stacca: la testa dei metatarsi resta a terra e le dita si
  piegano.
- Spalla: scapola e clavicola partecipano, circa 1 grado ogni 3 di elevazione.
- Il palmo si gira lungo l'avambraccio, non nel polso.
- Mani e piedi in aria si muovono ad arco intorno a spalla e anca.

`verifica.cjs` controlla circa 2.000 istanti, anche a meta' movimento: nessuna
giuntura supera i limiti di `LIMITI` di oltre 3 gradi. Alla prima esecuzione
aveva trovato 53 errori nelle pose precedenti.

**Fonte dei limiti.** Le medie `cdc` sono quelle degli uomini di 20-44 anni del
CDC Normal Joint Range of Motion Study
(https://archive.cdc.gov/www_cdc_gov/ncbddd/jointrom/index.html). I limiti `max`
usati per il controllo sono piu' larghi e **scelti da Claude** per posizioni
sotto carico o di grande mobilita': non sono valori clinici.

**Limiti noti.** Nessuna collisione fra parti del corpo: mani e tessuti possono
compenetrarsi. Niente muscoli che si contraggono. La cartwheel prep e' mostrata
in avanti, non di lato. Le pose non sono state riviste da un insegnante.

## 29. Muscoli al lavoro e omino piu' fluido (2026-12-23, branch `test-iniziale`)

### `corpo-umano/`: scheletro e muscoli cliccabili
Pagina a parte: 232 muscoli per lato (capi contati separatamente) piu' lo
scheletro. Si tocca un muscolo e lo si vede accorciare tra i suoi attacchi
mentre muove le ossa; in blu chi si allunga. Ricerca, strati, isola,
trasparente, scorrimento a mano, lunghezza in centimetri. Funzionamento,
rigenerazione e limiti: `corpo-umano/README.md`.

**Fonte**: Z-Anatomy (CC BY-SA 4.0), derivato da BodyParts3D (CC BY-SA 2.1 JP).
`atlante-dati.js` e' quindi **CC BY-SA 4.0** (`corpo-umano/LICENZA-DATI.md`): chi
lo ridistribuisce deve citare la fonte e usare la stessa licenza. Il resto del
codice non ne e' toccato. Nomi, origini, inserzioni e note in italiano sono
scritti da Claude: **da rivedere** se servono per insegnare.

**Verifica**: `corpo-umano/strumenti/verifica.cjs` misura che ogni muscolo si
accorci davvero in ogni azione dichiarata: 277 azioni, 0 problemi. Per due
(obliqui) si accorcia solo una parte delle fibre; gli intercostali sono esclusi.

### Omino: movimento
Prima ogni quadro era una fermata. Ora (`moto.js`) i quadri intermedi si
attraversano in velocita', le partenze e gli arrivi hanno accelerazione zero, una
media su circa un quarto di secondo arrotonda le traiettorie, le tenute oscillano
di pochi millimetri.

### Omino: fisica
`equilibrio.js` calcola baricentro (masse dei segmenti secondo de Leva 1996,
arrotondate) e poligono d'appoggio. `verifica.cjs` ora controlla circa 6.400
istanti del movimento reale: limiti articolari, contatti, velocita', baricentro
(3 cm di tolleranza nelle tenute, 8 nei movimenti; escluse le prove con muro,
sedia, stipite, fascia). Ha trovato e fatto correggere: corvo e gru, che stavano
10 cm dietro le mani; loto con le ginocchia per aria; appoggio su un piede
senza prima spostare il peso.

### Omino: aspetto e muscoli
Ombre di contatto nel colore, pelle con diffusione rossa, grinze nei tessuti.
Il pulsante «Muscoli» veste l'omino col modello di `corpo-umano`, in tutte le
prove. **Rosso = gruppi che lavorano, stima a mano di Claude** (`LAVORO`);
**blu = allungamento calcolato** rispetto alla posizione in piedi.

**Limiti noti.** Nessuna collisione tra parti del corpo. Le forze non sono
calcolate. Prestazioni non provate su un telefono vero.

## 30. L'omino e' il modello anatomico (2026-12-23, branch `test-iniziale`)

Pietro: il modello dei muscoli va bene, l'omino vestito no. Da qui la scelta:
**un corpo solo**. L'omino degli esercizi e' il modello di `corpo-umano/`, sempre;
la mesh MakeHuman vestita resta invisibile, proietta l'ombra e compare solo se i
4,7 MB del modello non si scaricano. Sfondo neutro al posto del giallo, luce
laterale, ombre ricevute anche dal corpo. «Giunture» mostra lo scheletro coi
muscoli in trasparenza. «Chi lavora» apre la legenda dei colori. Se i quadri al
secondo calano, la risoluzione scende da sola.

## 31. La mia mappa (2026-12-24, branch `test-iniziale`)

In `corpo-umano/`: il modello anatomico si colora con le misure di chi lo usa
(forza, elasticita', differenza tra i lati, cambiamento nel tempo, sensazioni).
30 misure fatte in casa, metodo e formato dei dati in `corpo-umano/README.md`.
I primi 9 risultati del test iniziale (11 voci, contando i lati) sono stati
copiati nella mappa; da qui in poi le due raccolte sono separate e il piano di
allenamento non legge ancora la mappa. Le maglie dei muscoli sono piu' fitte
(127 mila triangoli per meta' corpo, prima 88 mila).

## 32. Allenatore video (`analisi-video/`, 2026-12-24)

Richiesta: analizzare video di molti esercizi e varianti «studiando» filmati, capire anche yoga (Anukalana), animal flow e stili di tai chi, e correggere dal vivo con la fotocamera.

- **Lettore**: MediaPipe Pose nel browser (stessa libreria in pagina e in `strumenti/leggi.py`), quindi nessuna immagine lascia il dispositivo.
- **Tre modi di guardare**: `rip` (segnale angolare, massimi e minimi con isteresi), `s` (posizione tenuta), `flusso` (altezza, busto, ritmo, scatti, pause, rotondita', passaggi di peso, posizioni attraversate).
- **Dal vivo**: prima controlla campo e lato; poi giudica ogni ripetizione appena chiusa, al massimo una frase per volta, la stessa non prima di 7 s. Errori di postura colorati in rosso dopo 0,35 s e detti dopo 1,1 s. Yoga: confronto con la fascia 10-90% delle foto studiate. Flusso: una frase ogni 9 s al massimo.
- **Perche' regole e non una rete addestrata**: pochi esempi per variante; le regole si leggono, si correggono e spiegano l'errore.
- **YouTube** non e' raggiungibile dall'ambiente di lavoro: usate raccolte pubbliche su GitHub. Licenze, prove, limiti e trappole in `analisi-video/README.md`.
- **Non collegato** al piano ne' alla mappa: `misura` nel catalogo indica gia' la misura corrispondente di `corpo-umano/misure.js`.

## 33. Condizione muscolare, Helio e catalogo a 208 varianti (`analisi-video/`, 2026-12-24)

- **Catalogo**: da 107 a 208 varianti, 21 famiglie (nuove: calistenia, mobilita'). Ogni esercizio ha i pesi dei muscoli in `muscoli.js`.
- **I miei muscoli**: `condizione.js` calcola per 22 gruppi le serie equivalenti in 7 giorni, il recupero e l'andamento della forza (ultimi 21 giorni contro i 60 prima). Un esercizio fatto un lato per volta vale mezza serie per lato. Il corpo 3D e' quello di `corpo-umano/`, copiato in `corpo/` solo al momento della pubblicazione.
- **Sforzo** da 1 a 10 dopo la serie; senza, conta il rapporto col proprio massimo.
- **Helio Strap**: solo tramite file dell'export Zepp. Sonno corto (<6 ore) o battito a riposo +5 rallentano il recupero stimato, solo se i dati hanno al massimo 2 giorni. Le kcal vengono da Helio se c'e' uno sport in quell'orario, altrimenti da MET e peso. HRV e stress non sono nell'export. Il battito in diretta via Bluetooth non e' possibile dentro un artefatto.
- **Fotocamera anteriore**: corretta la scelta, il cambio dal vivo (il tasto era coperto dalla scena) e «Registra adesso», che apriva sempre quella posteriore.
- **Dati iniziali** nella pagina privata: 11 serie del test del 22/12 e 19 giorni Helio (20/10-7/11). Il piano e la mappa restano scollegati.

## 34. Il test iniziale dentro l'Allenatore video e sito pubblico (2026-12-24)

- **Perche'**: Pietro vuole fare le 23 prove rimaste con la nuova pagina. `analisi-video/test.js` usa prove, scale e omino di `test-iniziale/` senza duplicarli nel repository; la regola per scegliere la prova successiva e' la stessa.
- **Con la fotocamera**: 29 prove su 50 (12 delle 23 rimaste), tabella `CAM`. La serie si chiude da sola quando il conteggio non avanza (8-30 secondi secondo la prova), cosi' non si corre al telefono. Le altre vanno a tempo, o seguendo l'omino. Il valore letto si puo' sempre correggere.
- **Sforzo**: «Quanto ne avevi ancora?» diventa 10, 8, 6 o 4 nella collezione `serie` (10 meno le ripetizioni rimaste, circa). Scelta nostra.
- **Dati**: collezione `tentativi` della pagina privata, inizializzata con le 13 prove del 22/12. La vecchia pagina «Test iniziale uffh» ha una raccolta separata e non riceve le prove nuove.
- **Sito pubblico**: approvato da Pietro il 24/12. `deploy-web.yml` su `main` prende `analisi-video/` dal branch `test-iniziale` e lo pubblica in `/uffh/allenatore/`, solo con dati liberi. Li' non c'e' database: i risultati restano nel browser, separati da quelli della pagina privata. Se il passo fallisce, l'app Flutter viene pubblicata lo stesso.

## 35. L'omino come maestro, misura rapida e profilo (2026-12-25)

- **Da dove nasce**: i commenti di Pietro alle 20 prove del 24/12. La serie si chiudeva da sola, 11 prove su 23 non avevano la fotocamera, quando non riconosceva non diceva niente, il corvo contava 5 s su 20.
- **`segui.js`**: nessun video d'esempio. Le pose 3D dell'omino danno il bersaglio; 23 angoli (articolazioni, inclinazioni rispetto alla verticale, sguardo) con tolleranze di 22-45 gradi. Ogni parte (due braccia, due gambe, busto) ha il suo colore. Verso destro/sinistro scelto da solo.
  - Ripetizioni: proiezione sulla direzione tra i due istanti piu' lontani del ciclo, con soglia misurata sulla corsa di quella persona; per i cicli a piu' passaggi si segue la fase con programmazione dinamica.
  - Tenute: partono se la posizione somiglia, oppure se la persona e' ferma e piu' vicina alla posizione che all'inizio; poi il riferimento e' la persona stessa. Punti persi: il tempo continua.
  - Dove non basta: «Spaccata, isometrie» (tensione invisibile: conta i giri dell'omino), prove in cui i piedi si staccano di pochi centimetri, onda vertebrale (vede la testa e il busto, non la singola vertebra), respiro naturale (resta a mano).
- **Misura rapida**: 12 prove, circa 20 minuti con i riposi, in cinque qualita' (forza, flessibilita', equilibrio, abilita', respiro). Una prova fatta negli ultimi 28 giorni non si ripete. Le percentuali sono la distanza da un traguardo proposto da Claude, non un punteggio validato.
- **Flessibilita'**: tre prove nuove (`fl-spalle`, `fl-apertura`, `fl-accosciata`) piu' la pinza, con l'angolo misurato dalla fotocamera (campo `angolo` in `tentativi`). Errore atteso 10-15 gradi.
- **Gradini nuovi**: `loto-pratica` (mezzo loto, 1-3 minuti per lato, anche ogni giorno) e `loto-tre-quarti` (secondo piede sul polpaccio) tra mezzo loto e loto; `corvo-alto` tra corvo e gru. Occhi aperti e chiusi ora sono una scala sola, «Equilibrio su una gamba».
- **Omino**: animal flow con kick-through continuo; onda vertebrale con il nuovo parametro di posa `ond` (meta' schiena in anticipo sull'altra).
- **Campi nuovi in `tentativi`**: `daRifare`, `angolo`, `camera`/`senzaCamera`, `consigli`, `corretto`.
- **Il confronto corregge anche l'omino**: gli scarti sistematici con persone vere hanno mostrato che nel guerriero II la tibia davanti era inclinata di oltre 40 gradi; ora e' verticale e le 20 foto vere risultano verdi. Restano scarti sistematici da valutare con Pietro nel pike (angolo tra braccia e busto) e nello squat bulgaro (braccia).

## 36. La routine e' il test: sedute A/B/C, obiettivi e percorsi (2026-12-25)

- **Richiesta di Pietro**: la routine e' il test diviso in 3 giorni, con riscaldamenti; ricomporre l'app nel suo complesso, con obiettivi e roadmap.
- **Forma**: la pagina `analisi-video/` ha quattro sezioni: Oggi, Obiettivi, Muscoli, Esercizi. Le regole stanno in `programma.js` (solo calcoli, provabile con node), le pagine in `oggi.js`, l'esecuzione in `test.js`.
- **Sedute** (da `piano-allenamento.md`, con la fascia al posto delle taniche): A loto e spalle, B verticale e braccia, C spaccate, gambe e acrobazie. Riscaldamento, obiettivo e forza, yoga (2 saluti al sole in ogni seduta). 20-31 minuti stimati, 35 secondi di preparazione per esercizio compresi. Versione breve: 8-15 minuti, senza fascia.
- **Misura e dose**: la prima serie arriva dove la forma regge, con 1 o 2 ripetizioni di riserva, e va in `tentativi`; le successive sono al 75% (scelta di Claude). Un giro A+B+C passa per tutte le scale della misura rapida, che resta facoltativa. Una prova superata da un gradino piu' alto recente vale come fatta.
- **Gradini** (`gradino`): si lavora sul gradino sopra l'ultimo riuscito se il risultato e' almeno meta' del traguardo o non e' mai stato provato; altrimenti una serie di prova su quello e il lavoro su quello sotto. Una riuscita vale 42 giorni, cosi' una giornata storta non fa scendere. Le tenute per il loto crescono di 15 secondi per volta.
- **Obiettivi**: loto, verticale, spaccate, acrobazie, forza. Il primo entra come richiamo nelle sedute che non sono sue; uno spento esce. (Impostabili dal 25/12, sezione 37.) I gradini oltre l'app (stacchi dal muro, verticale libera, ruota, spaccata completa) sono scritti ma non guidati.
- **Tempo**: tre sedute a settimana, almeno un giorno in mezzo (avviso, non blocco); blocchi di quattro settimane dalla prima seduta, la quarta con una serie in meno (scelta di Claude). Avviso se i muscoli della seduta sono recuperati meno del 45% o se Helio segnala un recupero lento.
- **Ogni giorno, facoltativi**: mezzo loto 3 minuti per lato, una prova di tai chi a rotazione. Il piano tai chi di 46 giorni resta separato.
- **Dati**: collezione `sedute` `{id, tipo, breve, inizio, fine, minuti, fatti:[{n,id,valori,esito,assaggio}], saltati}` (`fine` nullo = interrotta sotto la meta', si ripropone); `profilo/obiettivi` `{lista:[{id,si}]}`; campo `seduta` in `tentativi`. Copia locale; una seduta in pausa si riprende entro 12 ore.
- **Omino**: nuove `ri-polsi`, `ri-pike-plank`, `ri-caviglie`, `curl-fascia`, `ponte-una-gamba`. `riscaldo: true` = fuori dalle scale.
- **Corretto**: in `corpo-umano/disegno.js` il primo fotogramma usava la matrice delle normali non ancora calcolata e il corpo poteva restare nero finche' non lo si toccava.
- **Verifiche**: `strumenti/verifica-programma.cjs [tentativi.json]`, 107 controlli; una seduta A intera nel browser con ricarica a meta', poi pausa, ripresa e interruzione. Mai provata da Claude su un telefono vero ne' da Pietro come routine: tempi e dosi da tarare.

## 37. Flessibilita', mobilita' articolare e obiettivi impostabili (2026-12-25)

- **Richiesta di Pietro**: i muscoli vanno indicati anche come flessibilita'; aggiungere la mobilita' articolare; gli obiettivi devono essere impostabili.
- **Due grandezze diverse** (scelta di Claude): *flessibilita'* = quanto un muscolo si lascia allungare, misurata con un aiuto (modo `P`: mano, cinghia, peso); *mobilita'* = quanto la giuntura arriva da sola (modo `A`). La differenza oltre 1,5 volte l'errore e' il *margine* non controllato. Se manca `P`, `A` vale come minimo («≥»). Le direzioni misurabili solo con il peso del corpo (Thomas, farfalla, ginocchio al muro, dita a terra) usano `P` anche per la mobilita'.
- **`analisi-video/mobilita.js`** (solo calcoli): 7 giunture (spalle, polsi, collo, colonna, anche, ginocchia, caviglie), 23 direzioni. Testi, riferimenti e muscoli vengono da `corpo-umano/misure.js`, la stessa lista di «La mia mappa»; `EXTRA` ha solo le 9 che mancavano. Muscoli -> 22 gruppi in automatico (peso almeno .6). Senza misura affidabile: tricipiti, dentato, tra le scapole.
  - Giuntura = media delle direzioni misurate, ognuna al massimo 100, piu' la direzione piu' stretta. Conta sempre il lato. Cambiamenti dentro l'errore = uguale; fotocamera e telefono non si confrontano tra loro.
  - Riferimenti `studio`: CDC (Soucie 2011, ampiezze passive), AAOS come riportati in PMC8167346, 78 adulti in PMC5045662. `obiettivo` = proposta di Claude.
- **`mobilita-pagina.js`**: sezione Corpo (ex Muscoli), viste «Flessibilita'» (muscoli colorati, destra e sinistra separate) e «Mobilita' articolare» (cerchi sulle giunture, pulsanti veri). Misura guidata: il modello 3D mostra il movimento (`MOSTRA` = varianti piu' fedeli di `movimenti.js`), il telefono fa da inclinometro con guida a voce, oppure fotocamera (4 prove) o valore scritto. Il modello si ferma mentre il sensore lavora.
- **Capacita' `motion`** aggiunta alla pagina privata; il consenso ricarica la pagina, che riapre la misura (`allenatore_misura_aperta`). Non funziona dentro l'app di Claude: serve il browser.
- **Obiettivi** (`normalizza`, `metaDi`, `gradino(..., meta)` in `programma.js`): per ogni scala fin dove arrivare e quanto (secondi o ripetizioni), data facoltativa, ordine, dentro/fuori dal programma. Si aggiungono esercizi (qualsiasi scala) e ampiezze (qualsiasi direzione, in gradi o cm).
  - Raggiunta la meta si mantiene quel gradino, non si sale. Una meta piu' alta del traguardo tiene sul gradino finche' non e' raggiunta.
  - Scala aggiunta: una serie in piu' dove c'e' gia', altrimenti due serie in una seduta (yoga e tai chi in C, le altre a turno A, C, B). Ampiezza aggiunta: il suo esercizio in tutte le sedute, parte «Mobilita'». Senza esercizio guidato (rotazioni della spalla, torace, collo, tallone al gluteo, punta del piede, polso verso il palmo) si misura soltanto.
  - `SERVE`: mobilita' da cui dipende ogni obiettivo di partenza (scelta di Claude); decide anche che cosa misurare prima.
- **Dati**: `misure` `{id, misura, modo, lato, valore, quando, da}`; `profilo/obiettivi` `{lista:[{id, si, entro?, mete?:{scala:{prova,valore}}, tipo?, scala?, misura?, modo?, valore?}]}`. I dati vecchi restano validi.
- **Verifiche**: `strumenti/verifica-mobilita.cjs`, 202 controlli; browser a 390 e 1280 px; sensore simulato (38 gradi letti 38). Mai provato con un sensore vero.

## 38. Prove d'angolo nelle sedute e massimo dal vivo (2026-12-25)

- **Richiesta di Pietro**: prove periodiche che misurano angoli di apertura per forza, equilibrio, flessibilita'; tenere traccia della cosa piu' grande fatta finche' non si interrompe; un modello del corpo piu' preciso; due filoni, app e motore. Il motore e' in `docs/MOTORE.md`.
- **Prove**: quattro gia' presenti (`fl-spalle`, `fl-apertura`, `fl-accosciata`, `yo-pinza`) piu' sei nuove con omino: `an-gamba-avanti`, `an-gamba-lato`, `an-gamba-dietro`, `an-tallone`, `an-divaricata`, `an-spaccata`.
- **Rotazione** (`ANGOLI`, `angoliOggi`, `OGNI` in `programma.js`): tre per seduta, una nella breve; non si ripetono prima di 12 giorni. Quelle passive stanno a muscoli caldi.
- **Dal vivo**: numero grande = massimo, sotto l'angolo di adesso e il record; la voce dice il nuovo massimo.
- **Alla fine**: ricontrollo con il lettore pesante, poi risultato, misura dubbia (non salvata) o non misurata, con «Rifai».
- **Dati** in `tentativi`: `angolo` (lato peggiore), `angoli: [destra, sinistra]`, `oscilla` per l'equilibrio su una gamba.
- **Peso**: il lettore pesante e' 27,7 MB.
- **Verifiche**: `verifica-misuratore.cjs` 79 controlli; le altre senza problemi; prova nel browser con un video 3D. Mai provato su un telefono vero.

