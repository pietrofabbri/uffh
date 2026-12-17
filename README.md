# Allenamento

App Android (Flutter) per allenamento a corpo libero (calisthenics), con
motore di progressione per categoria (spinta, trazione, core, gambe,
flessibilità, equilibrio, acrobazie) invece di un piano fisso. Pensata per
pavimento, muro e fascia elastica.

Stato: **in sviluppo attivo**, non più uno scheletro — motore di
progressione, sessione guidata a respiro sincronizzato, checkup periodico
di maturazione, persistenza locale, obiettivi, grafo dei prerequisiti e
storico/streak di aderenza sono già implementati e funzionanti. Vedi
[`docs/ROADMAP.md`](docs/ROADMAP.md) per cosa è fatto e cosa manca, e
[`docs/ARCHITETTURA.md`](docs/ARCHITETTURA.md) per le decisioni prese e il
perché di ciascuna.

## Riprendere questo progetto senza il contesto di una conversazione precedente

Questo repository è pensato per essere ripreso da zero — da una persona o da
un'AI diversa — leggendo solo quello che c'è qui, senza dipendere dalla
chat in cui è stato scritto un singolo pezzo. Per questo **ogni modifica
sostanziale viene sempre accompagnata da un aggiornamento di
`docs/ARCHITETTURA.md` (sezione numerata nuova, con data) e
`docs/ROADMAP.md`**, e il lavoro viene sempre pushato su questo repository
remoto (mai lasciato solo in locale) — così lo stato su GitHub è sempre
quello vero, aggiornato, da cui ripartire.

Per orientarsi in una nuova sessione:

1. Leggere **`docs/ROADMAP.md`** per intero — cosa è fatto, cosa manca, in
   che ordine.
2. Leggere **`docs/ARCHITETTURA.md`** per intero (sezioni in ordine
   cronologico) — il *perché* di ogni decisione, cosa è stato verificato e
   cosa no, cosa è stato deliberatamente lasciato fuori.
3. Solo a quel punto guardare il codice in `lib/` — i commenti nei file
   rimandano alle sezioni di `ARCHITETTURA.md` rilevanti, non il contrario.

Non assumere nulla da un riassunto di conversazione: se qualcosa in
`ARCHITETTURA.md`/`ROADMAP.md` sembra in contraddizione con ciò che si pensa
di sapere, questi due file sono la fonte di verità.

## Come ottenere un APK installabile

La cartella `android/` è già generata e committata nel repository (fatto
una volta con il workflow **"Bootstrap piattaforma Android"** — va rilanciato
solo se in futuro serve rigenerarla da zero). Per avere un APK aggiornato:

1. Fai push su `main` (o lancia a mano il workflow **"Build APK"** dalla tab
   **Actions** di GitHub).
2. Al termine della run, apri la run e scarica l'artifact
   `allenamento-debug-apk` dalla sezione in fondo alla pagina.
3. L'APK è di **debug** (non firmato per il Play Store): per installarlo sul
   telefono serve abilitare "Installa da fonti sconosciute" per il file
   scaricato.

Nessun Android Studio richiesto: tutta la compilazione avviene sui runner
GitHub Actions, gratuiti per questo volume di build.

## Sviluppo locale (opzionale)

Se si preferisce compilare in locale invece che via CI, serve Flutter
installato (`flutter doctor` per verificare), poi:

```
flutter pub get
flutter test      # prima di fidarsi di qualunque modifica, vedi ARCHITETTURA.md
flutter run       # su un dispositivo/emulatore connesso
flutter build apk --debug
```

## Struttura del progetto

```
lib/
  main.dart                      punto di ingresso dell'app
  data/
    catalog_exercises.dart       catalogo esercizi importato (vedi ARCHITETTURA.md)
  models/
    category.dart                categorie di fondamenta + attrezzatura disponibile
    exercise.dart                modello Esercizio + catalogo di esempio
    catalog_exercise.dart        modello per il catalogo importato
    ability.dart / muscle.dart   abilità e muscoli usati da Exercise.scores
    breathing.dart               pacing del respiro (hard/soft/libero)
    session.dart                 modello TrainingSession/SessionStep
    session_generator.dart       genera sessioni normali, brevi e di checkup
    session_player.dart          stato di riproduzione di una sessione
    session_playback_controller.dart  voce/toni/timer durante la sessione
    progress.dart                motore di progressione + storico/streak
    goals.dart                   obiettivi con priorità e copertura
    graph_layout.dart            layout del grafo dei prerequisiti
  screens/
    home_screen.dart             home: categorie, streak, sessione breve
    category_screen.dart         elenco esercizi di una categoria
    session_screen.dart          riproduzione sessione + recap
    maturity_screen.dart         "Cosa so fare" (maturazione per esercizio)
    graph_screen.dart            grafo dei prerequisiti
    goals_screen.dart            obiettivi
    history_screen.dart          storico sessioni (griglia + elenco)
  services/
    local_store.dart             persistenza locale (shared_preferences)
docs/
  ARCHITETTURA.md                decisioni prese, fonti pubbliche usate, perché
  ROADMAP.md                     cosa è fatto, cosa manca, in che ordine
.github/workflows/
  bootstrap.yml                  genera android/+web/ (da eseguire a mano se serve rigenerarli)
  build-apk.yml                  compila l'APK a ogni push
  deploy-web.yml                 pubblica un'anteprima web su GitHub Pages
```
