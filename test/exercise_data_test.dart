import 'package:flutter_test/flutter_test.dart';

import 'package:allenamento/models/category.dart';
import 'package:allenamento/models/exercise.dart';

/// Test di integrità del database esercizi (`seedExercises`,
/// lib/models/exercise.dart): controlli strutturali che finora venivano
/// fatti a mano con uno script Python ad ogni modifica (vedi
/// docs/ARCHITETTURA.md sezioni 11-20) -- qui diventano una verifica
/// permanente, così un futuro contributor (umano o AI) li ottiene
/// gratis eseguendo `flutter test`, senza dover conoscere quello
/// script.
void main() {
  test('nessun id duplicato', () {
    final ids = seedExercises.map((e) => e.id).toList();
    final unique = ids.toSet();
    expect(
      ids.length,
      unique.length,
      reason: 'id duplicati: ${ids.where((id) => ids.where((x) => x == id).length > 1).toSet()}',
    );
  });

  test('ogni prerequisiteId punta a un esercizio esistente', () {
    final ids = seedExercises.map((e) => e.id).toSet();
    for (final exercise in seedExercises) {
      for (final prereq in exercise.prerequisiteIds) {
        expect(
          ids.contains(prereq),
          isTrue,
          reason: "${exercise.id} ha un prerequisito inesistente: '$prereq'",
        );
      }
    }
  });

  test('nessun esercizio è prerequisito di sé stesso', () {
    for (final exercise in seedExercises) {
      expect(exercise.prerequisiteIds.contains(exercise.id), isFalse);
    }
  });

  test('ogni categoria di FitnessCategory ha almeno un esercizio', () {
    // Documenta esplicitamente lo stato di copertura: se questo test
    // fallisce dopo un cambiamento, è un segnale che una categoria è
    // rimasta scoperta -- vedi docs/ARCHITETTURA.md sezione 20 per la
    // cronologia di come trazione/coreLaterale/bodyline sono state
    // completate il 2026-09-24.
    final covered = seedExercises.map((e) => e.category).toSet();
    final missing = FitnessCategory.values.toSet().difference(covered);
    expect(missing, isEmpty, reason: 'categorie senza esercizi: $missing');
  });
}
