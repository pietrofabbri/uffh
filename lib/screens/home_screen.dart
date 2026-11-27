import 'package:flutter/material.dart';

import '../models/category.dart';
import '../models/exercise.dart';
import '../models/goals.dart';
import '../models/progress.dart';
import '../models/session.dart';
import '../models/session_generator.dart';
import 'category_screen.dart';
import 'goals_screen.dart';
import 'graph_screen.dart';
import 'history_screen.dart';
import 'maturity_screen.dart';
import 'session_screen.dart';

/// Schermata iniziale: una categoria per riga, con il livello raggiunto
/// (derivato dagli esercizi acquisiti — vedi
/// [ProgressController.levelFor]) e il prossimo passo consigliato (vedi
/// [ProgressController.nextStepFor]).
class HomeScreen extends StatelessWidget {
  final ProgressController progress;
  final GoalsController goals;

  const HomeScreen({super.key, required this.progress, required this.goals});

  @override
  Widget build(BuildContext context) {
    final byCategory = <FitnessCategory, List<Exercise>>{
      for (final category in FitnessCategory.values)
        category: seedExercises.where((e) => e.category == category).toList(),
    };

    return Scaffold(
      appBar: AppBar(
        title: const Text('Allenamento'),
        actions: [
          IconButton(
            tooltip: 'Cosa so fare',
            icon: const Icon(Icons.insights_outlined),
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute(
                builder: (context) => MaturityScreen(
                  exercises: seedExercises,
                  progress: progress,
                ),
              ),
            ),
          ),
          IconButton(
            tooltip: 'Grafo dei prerequisiti',
            icon: const Icon(Icons.hub_outlined),
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute(
                builder: (context) => GraphScreen(
                  exercises: seedExercises,
                  progress: progress,
                ),
              ),
            ),
          ),
          IconButton(
            tooltip: 'Obiettivi',
            icon: const Icon(Icons.track_changes_outlined),
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute(
                builder: (context) => GoalsScreen(
                  goals: goals,
                  progress: progress,
                  exercises: seedExercises,
                ),
              ),
            ),
          ),
          IconButton(
            tooltip: 'Storico sessioni',
            icon: const Icon(Icons.calendar_month_outlined),
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute(
                builder: (context) => HistoryScreen(progress: progress),
              ),
            ),
          ),
          IconButton(
            tooltip: 'Fai un checkup adesso',
            icon: const Icon(Icons.fact_check_outlined),
            onPressed: () => _startCheckup(context, showEmptyMessage: true),
          ),
        ],
      ),
      body: ListenableBuilder(
        listenable: progress,
        builder: (context, _) {
          return ListView(
            children: [
              _AdherenceSummary(progress: progress),
              _QuickSessionButton(
                onPressed: () => _startSession(context, quick: true),
              ),
              for (final entry in byCategory.entries)
                _CategoryTile(
                  category: entry.key,
                  exercises: entry.value,
                  progress: progress,
                ),
            ],
          );
        },
      ),
      // Sessione guidata a respiro sincronizzato (docs/ARCHITETTURA.md,
      // sezione 9): genera una sessione vera al momento del tocco, dal
      // database di esercizi e dai progressi correnti
      // (`generateSession`, lib/models/session_generator.dart,
      // docs/ROADMAP.md punto 2) — non più la sequenza fissa
      // `demoFlowSession`, che resta in session.dart solo come esempio.
      // Prima di avviarla, risolve eventuali richieste di "maturazione
      // completa" in sospeso (docs/ARCHITETTURA.md sezione 16).
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _startSession(context),
        icon: Icon(
          progress.isCheckupDue
              ? Icons.fact_check_outlined
              : Icons.self_improvement,
        ),
        label: Text(
          progress.isCheckupDue ? 'Checkup di maturazione' : 'Inizia sessione',
        ),
      ),
    );
  }

  /// Avvia un checkup di maturazione (docs/ARCHITETTURA.md sezioni 18 e
  /// 20): da [_startSession] quando è dovuto automaticamente (ogni
  /// [ProgressController.checkupIntervalSessions] sessioni), oppure a
  /// piacere in qualsiasi momento tramite l'icona dedicata nell'AppBar
  /// -- Pietro ha chiesto esplicitamente di poterlo fare quando vuole,
  /// non solo quando l'app lo impone. Ritorna `true` se ha davvero
  /// aperto una sessione di checkup (il chiamante non deve fare altro),
  /// `false` se non c'era nulla da ricontrollare.
  ///
  /// [showEmptyMessage] controlla se avvisare esplicitamente quando non
  /// c'è nulla da ricontrollare: utile per l'avvio manuale (altrimenti
  /// toccare l'icona non darebbe alcun riscontro), superfluo per il
  /// trigger automatico (dove "non c'è nulla" è un esito normale e
  /// silenzioso, non un'azione dell'utente da confermare).
  Future<bool> _startCheckup(
    BuildContext context, {
    required bool showEmptyMessage,
  }) async {
    final checkupExercises = progress.exercisesForCheckup(seedExercises);
    if (checkupExercises.isEmpty) {
      // Nulla ancora acquisito da ricontrollare: nessun checkup ha
      // senso, non blocchiamo chi sta ancora ai primi passi.
      progress.completeCheckup();
      if (showEmptyMessage && context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Nessun esercizio acquisito da ricontrollare ancora'),
          ),
        );
      }
      return false;
    }

    final checkupSession = generateCheckupSession(
      progress: progress,
      allExercises: seedExercises,
    );
    if (!context.mounted) return false;
    await Navigator.of(context).push(
      MaterialPageRoute(
        builder: (context) => SessionScreen(
          session: checkupSession,
          progress: progress,
          isCheckup: true,
        ),
      ),
    );
    return true;
  }

  /// Genera la sessione, ma prima chiede all'utente cosa fare di ogni
  /// esercizio a maturazione completa in sospeso (vedi
  /// [ProgressController.hasPendingUpgrade], docs/ARCHITETTURA.md
  /// sezione 16): aumentare la difficoltà (resta nella sessione, più a
  /// lungo) o passare al prossimo esercizio della catena (lo sostituisce
  /// da qui in poi). Solo se qualcosa è cambiato rigenera la sessione,
  /// così le scelte fatte si riflettono davvero in cosa viene proposto.
  ///
  /// [quick] (docs/ARCHITETTURA.md sezione 25) chiede la variante
  /// "Sessione breve" per i giorni pieni al posto di quella normale da
  /// 20 minuti: stesso algoritmo di [generateSession], solo
  /// [quickSessionTargetDuration] e un solo giro delle categorie. Il
  /// checkup di maturazione, quando dovuto, ha comunque la precedenza
  /// anche qui -- e' gia' di per se' capato a 15 minuti (sezione 23),
  /// non ha senso un terzo livello di "breve del breve".
  Future<void> _startSession(BuildContext context, {bool quick = false}) async {
    // Checkup di maturazione obbligatorio (docs/ARCHITETTURA.md sezione
    // 18): se e' dovuto, lo si avvia AL POSTO della sessione normale
    // richiesta -- e' cosi' che diventa un vincolo reale e non un
    // promemoria ignorabile. Occorre toccare di nuovo "Inizia sessione"
    // per ottenere davvero la sessione normale, una volta risolto.
    if (progress.isCheckupDue) {
      final started = await _startCheckup(context, showEmptyMessage: false);
      if (started) return;
    }

    final targetDuration =
        quick ? quickSessionTargetDuration : const Duration(minutes: 20);
    final maxRounds = quick ? 1 : 4;
    final sessionName = quick ? 'Sessione breve' : 'Sessione';

    var session = generateSession(
      progress: progress,
      allExercises: seedExercises,
      targetDuration: targetDuration,
      maxRounds: maxRounds,
      name: sessionName,
    );

    final exercisesInSession = <String, Exercise>{
      for (final step in session.steps)
        if (step is ExerciseStep) step.exercise.id: step.exercise,
    };
    final pending =
        exercisesInSession.values.where(progress.hasPendingUpgrade).toList();

    for (final exercise in pending) {
      if (!context.mounted) return;
      final moveToNext = await _askUpgradeChoice(context, exercise);
      if (moveToNext == null) continue; // chiuso senza scegliere: richiesta ancora aperta la prossima volta
      progress.resolveUpgrade(exercise.id, moveToNext: moveToNext);
    }

    if (pending.isNotEmpty) {
      session = generateSession(
        progress: progress,
        allExercises: seedExercises,
        targetDuration: targetDuration,
        maxRounds: maxRounds,
        name: sessionName,
      );
    }

    if (!context.mounted) return;
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (context) => SessionScreen(session: session, progress: progress),
      ),
    );
  }

  /// `true` = passa al prossimo esercizio della catena, `false` = resta
  /// su questo aumentando la difficoltà, `null` = chiuso senza scegliere
  /// (vedi [ProgressController.resolveUpgrade]).
  Future<bool?> _askUpgradeChoice(BuildContext context, Exercise exercise) {
    return showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('${exercise.name}: pronto per il prossimo passo?'),
        content: const Text(
          "Hai raggiunto la maturazione completa su questo esercizio. "
          'Vuoi aumentare la difficoltà restando su questo esercizio, '
          'o passare al prossimo della catena?',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: const Text('Aumenta la difficoltà'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(context).pop(true),
            child: const Text('Passa al successivo'),
          ),
        ],
      ),
    );
  }
}

/// Riepilogo "giorni di fila"/"sessioni questa settimana" in cima alla
/// home (docs/ARCHITETTURA.md sezione 24): rende visibile l'aderenza
/// nel tempo, invece di mostrare solo cosa fare oggi. Niente da mostrare
/// finché non c'è ancora stata una sola sessione -- uno streak a zero
/// non motiva nessuno, è solo rumore al primo avvio. Tocco -> apre
/// [HistoryScreen] (docs/ARCHITETTURA.md sezione 26), per chi vuole
/// vedere più dei due numeri aggregati mostrati qui.
class _AdherenceSummary extends StatelessWidget {
  final ProgressController progress;

  const _AdherenceSummary({required this.progress});

  @override
  Widget build(BuildContext context) {
    final streak = progress.currentStreakDays();
    final weekCount = progress.sessionsInLastDays(7);
    if (streak == 0 && weekCount == 0) return const SizedBox.shrink();

    return InkWell(
      onTap: () => Navigator.of(context).push(
        MaterialPageRoute(
          builder: (context) => HistoryScreen(progress: progress),
        ),
      ),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
        child: Row(
          children: [
            if (streak > 0) ...[
              const Icon(Icons.local_fire_department, size: 20),
              const SizedBox(width: 4),
              Text(
                streak == 1 ? '1 giorno di fila' : '$streak giorni di fila',
                style: Theme.of(context).textTheme.labelLarge,
              ),
              const SizedBox(width: 16),
            ],
            Text(
              weekCount == 1
                  ? '1 sessione questa settimana'
                  : '$weekCount sessioni questa settimana',
              style: Theme.of(context).textTheme.bodyMedium,
            ),
            const Spacer(),
            const Icon(Icons.chevron_right, size: 18),
          ],
        ),
      ),
    );
  }
}

/// Scorciatoia per una sessione più corta nei giorni pieni (docs/
/// ARCHITETTURA.md sezione 25): seconda leva di aderenza insieme allo
/// storico/streak di [_AdherenceSummary] (sezione 24). Chiama
/// `_startSession(context, quick: true)` -- stesso [generateSession]
/// della sessione normale, solo [quickSessionTargetDuration] e un solo
/// giro delle categorie, non un algoritmo diverso. Sempre visibile
/// (anche al primo avvio): a differenza dello streak, non ha bisogno di
/// storico per avere senso.
class _QuickSessionButton extends StatelessWidget {
  final VoidCallback onPressed;

  const _QuickSessionButton({required this.onPressed});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
      child: Align(
        alignment: Alignment.centerLeft,
        child: OutlinedButton.icon(
          onPressed: onPressed,
          icon: const Icon(Icons.bolt_outlined, size: 18),
          label: const Text('Sessione breve (8 min) per i giorni pieni'),
        ),
      ),
    );
  }
}

class _CategoryTile extends StatelessWidget {
  final FitnessCategory category;
  final List<Exercise> exercises;
  final ProgressController progress;

  const _CategoryTile({
    required this.category,
    required this.exercises,
    required this.progress,
  });

  @override
  Widget build(BuildContext context) {
    final level = progress.levelFor(category, exercises);
    final next = progress.nextStepFor(category, exercises);

    final String subtitle;
    if (exercises.isEmpty) {
      subtitle = 'Nessun esercizio ancora in questa categoria';
    } else if (next == null) {
      subtitle = 'Livello $level — completata con gli esercizi attuali';
    } else {
      subtitle = 'Livello $level — prossimo: ${next.name}';
    }

    return ListTile(
      title: Text(category.label),
      subtitle: Text(subtitle),
      trailing: const Icon(Icons.chevron_right),
      onTap: () => Navigator.of(context).push(
        MaterialPageRoute(
          builder: (context) => CategoryScreen(
            category: category,
            exercises: exercises,
            progress: progress,
          ),
        ),
      ),
    );
  }
}
