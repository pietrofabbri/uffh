import 'package:flutter_test/flutter_test.dart';

import 'package:allenamento/models/ability.dart';
import 'package:allenamento/models/goals.dart';
import 'package:allenamento/models/muscle.dart';
import 'package:allenamento/models/progress.dart';

/// Test di `toJson`/`fromJson` di [ProgressController]/[GoalsController]
/// (docs/ARCHITETTURA.md sezione 22). Puramente sulle trasformazioni
/// dati -- nessuna dipendenza da `shared_preferences`/`LocalStore`, che
/// userebbe plugin nativi non disponibili in `flutter test` senza un
/// mock: qui si verifica solo che lo stato sopravviva intatto a un giro
/// di andata/ritorno attraverso una Map JSON-compatibile, che è
/// esattamente ciò che `LocalStore` salva e ricarica.
void main() {
  group('ProgressController', () {
    test('round-trip: stato vuoto', () {
      final restored = ProgressController.fromJson(const {});
      expect(restored.masteredExerciseIds, isEmpty);
      expect(restored.sessionsSinceCheckup, 0);
    });

    test('round-trip: stato popolato sopravvive intatto', () {
      final original = ProgressController(
        masteredExerciseIds: {'pushup-standard', 'ponte-spalle'},
        maturity: {'pushup-standard': 75.0, 'ponte-spalle': 40.0},
        challengeLevel: {'pushup-standard': 2},
        sessionsSinceCheckup: 3,
        history: [
          SessionHistoryEntry(
            completedAt: DateTime(2026, 11, 18, 7, 30),
            duration: const Duration(minutes: 18),
            isCheckup: false,
          ),
          SessionHistoryEntry(
            completedAt: DateTime(2026, 11, 19, 7, 30),
            duration: const Duration(minutes: 12),
            isCheckup: true,
          ),
        ],
      );

      final restored = ProgressController.fromJson(original.toJson());

      expect(restored.masteredExerciseIds, original.masteredExerciseIds);
      expect(restored.sessionsSinceCheckup, 3);
      expect(restored.totalSessionsCompleted, 2);
      expect(restored.history.last.isCheckup, isTrue);
      expect(restored.history.last.duration, const Duration(minutes: 12));
      // toJson() e' la stessa interfaccia usata da LocalStore per
      // salvare: un giro completo deve ridare esattamente la stessa Map,
      // inclusi i campi (maturity, challengeLevel, history) non esposti
      // da nessun altro getter pubblico su un id grezzo.
      expect(restored.toJson(), original.toJson());
    });

    test('json incompleto/corrotto torna ai default invece di fallire', () {
      final restored = ProgressController.fromJson({
        'masteredExerciseIds': null,
        'sessionsSinceCheckup': 'non-un-numero',
        'history': [
          {'completedAt': 'non-una-data'},
          {'completedAt': 42},
          'non-una-mappa',
          null,
        ],
      });
      expect(restored.masteredExerciseIds, isEmpty);
      expect(restored.sessionsSinceCheckup, 0);
      expect(restored.history, isEmpty);
    });
  });

  group('GoalsController', () {
    test('round-trip: stato vuoto', () {
      final restored = GoalsController.fromJson(const {});
      expect(restored.namedGoals, isEmpty);
      expect(restored.activeWeightCount, 0);
    });

    test('round-trip: pesi e obiettivi con nome sopravvivono intatti', () {
      final original = GoalsController(
        weights: {
          Muscle.femorali: {Ability.flessibilita: GoalWeight.alta},
          Muscle.tricipiti: {Ability.forza: GoalWeight.media},
        },
        namedGoals: const [
          NamedGoal(name: 'Loto', priority: 1),
          NamedGoal(name: 'Verticale', priority: 2),
        ],
      );

      final restored = GoalsController.fromJson(original.toJson());

      expect(
        restored.weightOf(Muscle.femorali, Ability.flessibilita),
        GoalWeight.alta,
      );
      expect(
        restored.weightOf(Muscle.tricipiti, Ability.forza),
        GoalWeight.media,
      );
      expect(restored.namedGoals.map((g) => g.name), ['Loto', 'Verticale']);
    });

    test('chiavi enum non riconosciute vengono ignorate, non fanno fallire', () {
      final restored = GoalsController.fromJson({
        'weights': {
          'muscolo-inesistente': {'forza': 'alta'},
          'femorali': {'abilita-inesistente': 'alta'},
        },
      });
      expect(restored.activeWeightCount, 0);
    });
  });
}
