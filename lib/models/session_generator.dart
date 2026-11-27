import 'breathing.dart';
import 'category.dart';
import 'exercise.dart';
import 'progress.dart';
import 'session.dart';

/// Ordine di scorrimento delle categorie in una sessione generata:
/// pensato per alternare lavoro "hard" (forza/skill) e "soft"
/// (flessibilita'), cosi' che la sessione non sia un blocco di forza
/// seguito da un blocco di mobilita' separato -- coerente con la scelta
/// di flow continuo di docs/ARCHITETTURA.md sezione 9. Categorie senza
/// esercizi (oggi coreFrontale/coreLaterale/corePosteriore/bodyline/
/// gambe) vengono saltate automaticamente da [generateSession].
const _categoryOrder = [
  FitnessCategory.spinta,
  FitnessCategory.flessibilita,
  FitnessCategory.trazione,
  FitnessCategory.equilibrio,
  FitnessCategory.gambe,
  FitnessCategory.coreFrontale,
  FitnessCategory.coreLaterale,
  FitnessCategory.corePosteriore,
  FitnessCategory.bodyline,
  FitnessCategory.acrobazie,
];

/// Durata di un passo di lavoro per [BreathPacing], di default. Numeri di
/// partenza -- NON ancora tarati su una prova pratica come il pacing del
/// respiro stesso (docs/ARCHITETTURA.md sezione 9.1, soft 5s->4s dopo la
/// prima prova): "hard" e' pensato per skill/forza a tentativi/ripetizioni
/// brevi e controllate (2s/atto -> 40s = ~20 atti), "soft" per lavoro di
/// mobilita' piu' prolungato (4s/atto -> 60s = ~15 atti).
const _durationForPacing = {
  BreathPacing.hard: Duration(seconds: 40),
  BreathPacing.soft: Duration(seconds: 60),
};

/// Durata di un passo di CHECKUP per [BreathPacing], espressa in numero
/// di atti respiratori invece che in secondi (richiesta di Pietro,
/// 2026-10-07, docs/ARCHITETTURA.md sezione 23): "misurare il checkup in
/// respiri" si traduce in questa mappa, cosi' la durata di ogni
/// esercizio resta legata al pacing del respiro (vedi
/// [BreathPacingTiming.breathPhaseDuration] in breathing.dart) invece che
/// a un numero di secondi arbitrario. Stessi numeri di
/// [_durationForPacing] (20 atti hard x 2s/atto = 40s, 15 atti soft x
/// 4s/atto = 60s): non cambia quanto dura un esercizio nel checkup,
/// cambia solo l'unita' in cui quella durata e' espressa e calcolata.
const _checkupBreathCount = {
  BreathPacing.hard: 20,
  BreathPacing.soft: 15,
};

Duration _checkupDurationFor(BreathPacing pacing) =>
    pacing.breathPhaseDuration! * _checkupBreathCount[pacing]!;

/// Tetto massimo di durata di un checkup di maturazione (richiesta di
/// Pietro, 2026-10-07, docs/ARCHITETTURA.md sezione 23): se gli esercizi
/// gia' acquisiti non rientrano tutti entro questo tempo,
/// [generateCheckupSession] si ferma qui, e il resto viene ricontrollato
/// al checkup successivo invece che in un unico checkup molto lungo --
/// vedi [ProgressController.exercisesForCheckupRotated] e
/// [ProgressController.recordCheckupRoundCovered].
const checkupMaxDuration = Duration(minutes: 15);

/// Durata-obiettivo di una sessione "breve" per i giorni pieni (docs/
/// ARCHITETTURA.md sezione 25): [HomeScreen] la passa a [generateSession]
/// insieme a `maxRounds: 1` quando l'utente sceglie la scorciatoia
/// "Sessione breve" invece della sessione normale da 20 minuti. Non è un
/// algoritmo diverso -- stessa logica di sblocco/scorrimento categorie di
/// [generateSession], solo un obiettivo di tempo più basso e un solo
/// giro (niente "secondo set" degli stessi esercizi). Numero di partenza,
/// non ancora tarato su una prova pratica, stesso spirito delle altre
/// costanti di questo file.
const quickSessionTargetDuration = Duration(minutes: 8);

/// Genera una [TrainingSession] vera dal database di esercizi e dai
/// progressi correnti, al posto di una sequenza fissa come
/// [demoFlowSession] (docs/ROADMAP.md, punto 2).
///
/// Funzione pura (nessuno stato, nessun effetto collaterale): stesso
/// [progress]/[allExercises] -> stessa sessione, facile da testare senza
/// widget (vedi `test/session_generator_test.dart`), stesso principio di
/// [TrainingSessionPlayer.stateAt] (lib/models/session_player.dart).
///
/// Algoritmo, deliberatamente semplice per una prima versione -- le
/// scelte numeriche sotto sono ipotesi ragionevoli, non richieste
/// esplicitamente da Pietro, da tarare dopo una prova pratica come gia'
/// fatto per il pacing del respiro:
/// 1. Scorre le categorie nell'ordine [_categoryOrder].
/// 2. Per ciascuna, chiede a [ProgressController.nextStepFor] il
///    prossimo esercizio sbloccato-non-acquisito di livello piu' basso.
///    Categorie senza esercizi, o gia' completate con quelli attuali,
///    vengono saltate.
/// 3. Aggiunge l'esercizio come [ExerciseStep]: pacing hard per tutte le
///    categorie tranne flessibilita' (soft), durata da
///    [_durationForPacing].
/// 4. Tra un esercizio e il successivo inserisce un [RecoveryStep].
/// 5. Se dopo un giro completo delle categorie la durata totale non ha
///    ancora raggiunto [targetDuration], rifa' un altro giro (e' normale
///    ripetere lo stesso esercizio piu' volte in una seduta -- un
///    secondo "set") fino a un massimo di [maxRounds], per non entrare in
///    loop se il database ha troppo pochi esercizi sbloccati per
///    riempire il tempo richiesto (o li ha gia' acquisiti tutti).

/// Genera una sessione di CHECKUP di maturazione (docs/ARCHITETTURA.md
/// sezione 18) -- diversa da [generateSession]:
/// - include TUTTI gli esercizi gia' acquisiti (vedi
///   [ProgressController.exercisesForCheckup]), non solo il prossimo
///   passo non ancora acquisito per categoria, e ciascuno una volta
///   sola (nessun giro ripetuto: il checkup verifica la tenuta, non fa
///   volume);
/// - usa sempre la durata di BASE di [_durationForPacing], MAI il
///   bonus per [ProgressController.challengeLevelOf]: il punto e'
///   verificare che la forma minima regga ancora, non ripetere la
///   variante piu' impegnativa raggiunta nel tempo -- altrimenti un
///   checkup su molti esercizi con livello di sfida alto stancherebbe
///   troppo per essere sostenibile ogni [ProgressController.
///   checkupIntervalSessions] sessioni (richiesta esplicita di
///   Pietro: "nella forma minima, sennò ci si stanca");
/// - MAI mescola l'ordine: usa esattamente l'ordine restituito da
///   [ProgressController.exercisesForCheckupRotated] (categoria poi
///   livello, a partire dal punto in cui il checkup precedente si era
///   fermato), per non far saltare chi lo esegue da una catena
///   all'altra a caso (altra richiesta esplicita di Pietro, "non
///   possono essere fatti in ordine casuale per non disperdere
///   energie");
/// - **non supera [maxDuration]** (default [checkupMaxDuration], 15
///   minuti -- richiesta di Pietro, 2026-10-07, docs/ARCHITETTURA.md
///   sezione 23): se gli esercizi acquisiti non rientrano tutti, si
///   ferma appena il prossimo esercizio farebbe sforare il tetto (il
///   primo esercizio e' sempre incluso, anche da solo supererebbe
///   [maxDuration], per non restituire mai un checkup vuoto quando c'e'
///   qualcosa da ricontrollare). Il resto va ricontrollato al checkup
///   successivo: il chiamante deve avvisare
///   [ProgressController.recordCheckupRoundCovered] con gli esercizi
///   davvero mostrati (cioe' gli `ExerciseStep` della sessione
///   restituita), non con [ProgressController.exercisesForCheckup] per
///   intero.
TrainingSession generateCheckupSession({
  required ProgressController progress,
  required List<Exercise> allExercises,
  Duration maxDuration = checkupMaxDuration,
  String name = 'Checkup di maturazione',
}) {
  final ordered = progress.exercisesForCheckupRotated(allExercises);
  final steps = <SessionStep>[];
  var total = Duration.zero;

  for (final exercise in ordered) {
    final pacing = exercise.category == FitnessCategory.flessibilita
        ? BreathPacing.soft
        : BreathPacing.hard;
    final duration = _checkupDurationFor(pacing);
    final recoveryDuration =
        steps.isEmpty ? Duration.zero : const RecoveryStep().duration;

    if (steps.isNotEmpty && total + recoveryDuration + duration > maxDuration) {
      break;
    }

    if (steps.isNotEmpty) steps.add(const RecoveryStep());
    steps.add(ExerciseStep(exercise: exercise, pacing: pacing, duration: duration));
    total += recoveryDuration + duration;
  }

  return TrainingSession(name: name, steps: steps);
}

TrainingSession generateSession({
  required ProgressController progress,
  required List<Exercise> allExercises,
  Duration targetDuration = const Duration(minutes: 20),
  int maxRounds = 4,
  String name = 'Sessione',
}) {
  final steps = <SessionStep>[];
  var total = Duration.zero;

  for (var round = 0; round < maxRounds && total < targetDuration; round++) {
    var addedThisRound = false;
    for (final category in _categoryOrder) {
      if (total >= targetDuration) break;

      final categoryExercises =
          allExercises.where((e) => e.category == category).toList();
      final next = progress.nextStepFor(category, categoryExercises);
      if (next == null) continue;

      final pacing = category == FitnessCategory.flessibilita
          ? BreathPacing.soft
          : BreathPacing.hard;
      // Un esercizio a maturazione completa su cui l'utente ha scelto
      // di restare (invece di passare al successivo, vedi
      // ProgressController.resolveUpgrade) guadagna qualche secondo in
      // piu' per giro di "sfida" -- un'approssimazione di "piu'
      // ripetizioni", finche' il modello non ha un vero conteggio di
      // ripetizioni (docs/ARCHITETTURA.md sezione 16).
      final challengeLevel = progress.challengeLevelOf(next);
      final duration = _durationForPacing[pacing]! +
          Duration(seconds: 15 * challengeLevel);

      if (steps.isNotEmpty) {
        const recovery = RecoveryStep();
        steps.add(recovery);
        total += recovery.duration;
      }
      steps.add(ExerciseStep(exercise: next, pacing: pacing, duration: duration));
      total += duration;
      addedThisRound = true;
    }
    if (!addedThisRound) break;
  }

  return TrainingSession(name: name, steps: steps);
}
