import 'package:flutter/material.dart';

import '../models/progress.dart';

/// "Storico sessioni": vista di dettaglio sullo storico di
/// [ProgressController.history] (docs/ARCHITETTURA.md sezione 24), che in
/// home resta volutamente ridotto a due numeri aggregati
/// (`_AdherenceSummary` in home_screen.dart). Qui invece si vede
/// un'attività giorno per giorno (griglia stile "contributi", ultime 5
/// settimane) e l'elenco delle singole sessioni completate, più recenti
/// per prime -- il passo successivo esplicitamente lasciato aperto dalla
/// sezione 24 ("Nessuna vista calendario/storico dettagliato"), vedi
/// sezione 26.
///
/// Nessuno stato nuovo: legge soltanto [ProgressController.history], già
/// persistito da sezione 22/24 -- questa schermata non introduce nessuna
/// nuova chiave da salvare.
class HistoryScreen extends StatelessWidget {
  final ProgressController progress;

  const HistoryScreen({super.key, required this.progress});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Storico sessioni')),
      body: ListenableBuilder(
        listenable: progress,
        builder: (context, _) {
          final history = progress.history;
          if (history.isEmpty) {
            return const Center(
              child: Text('Nessuna sessione completata ancora'),
            );
          }

          final recent = history.reversed.toList();

          return ListView(
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 4),
                child: Text(
                  progress.totalSessionsCompleted == 1
                      ? '1 sessione in tutto'
                      : '${progress.totalSessionsCompleted} sessioni in tutto',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
                child: _ActivityGrid(history: history),
              ),
              const Divider(height: 1),
              for (final entry in recent) _HistoryRow(entry: entry),
            ],
          );
        },
      ),
    );
  }
}

/// Griglia "stile contributi" delle ultime [_daysShown] giornate: un
/// quadratino colorato per ogni giorno con almeno una sessione completata
/// (normale o checkup), spento altrimenti. Nessun calcolo nuovo -- stessi
/// dati grezzi di [ProgressController.currentStreakDays] (stesso
/// `_dateOnly` concettuale), solo mostrati estesi su più giorni invece
/// che ridotti a un unico numero.
class _ActivityGrid extends StatelessWidget {
  final List<SessionHistoryEntry> history;

  const _ActivityGrid({required this.history});

  static const _daysShown = 35;
  static const _columns = 7;

  @override
  Widget build(BuildContext context) {
    final today = DateTime.now();
    final todayOnly = DateTime(today.year, today.month, today.day);
    final practicedDays = {
      for (final entry in history)
        DateTime(
          entry.completedAt.year,
          entry.completedAt.month,
          entry.completedAt.day,
        ),
    };

    final days = [
      for (var i = _daysShown - 1; i >= 0; i--)
        todayOnly.subtract(Duration(days: i)),
    ];

    final activeColor = Theme.of(context).colorScheme.primary;
    final inactiveColor = Theme.of(context).colorScheme.surfaceContainerHighest;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Ultime 5 settimane',
          style: Theme.of(context).textTheme.labelMedium,
        ),
        const SizedBox(height: 8),
        GridView.count(
          crossAxisCount: _columns,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 4,
          crossAxisSpacing: 4,
          children: [
            for (final day in days)
              Tooltip(
                message: '${day.day.toString().padLeft(2, '0')}/'
                    '${day.month.toString().padLeft(2, '0')}'
                    '${practicedDays.contains(day) ? ' — allenato' : ''}',
                child: AspectRatio(
                  aspectRatio: 1,
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      color: practicedDays.contains(day)
                          ? activeColor
                          : inactiveColor,
                      borderRadius: BorderRadius.circular(4),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ],
    );
  }
}

class _HistoryRow extends StatelessWidget {
  final SessionHistoryEntry entry;

  const _HistoryRow({required this.entry});

  @override
  Widget build(BuildContext context) {
    final d = entry.completedAt;
    final date = '${d.day.toString().padLeft(2, '0')}/'
        '${d.month.toString().padLeft(2, '0')}/${d.year}';
    final minutes = entry.duration.inMinutes;

    return ListTile(
      leading: Icon(
        entry.isCheckup ? Icons.fact_check_outlined : Icons.self_improvement,
      ),
      title: Text(date),
      subtitle: Text(
        entry.isCheckup
            ? 'Checkup di maturazione — $minutes min'
            : 'Sessione — $minutes min',
      ),
    );
  }
}
