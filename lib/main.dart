import 'package:flutter/material.dart';

import 'models/goals.dart';
import 'models/progress.dart';
import 'screens/home_screen.dart';
import 'services/local_store.dart';

Future<void> main() async {
  // Persistenza locale (docs/ARCHITETTURA.md sezione 22): ricostruisce
  // ProgressController/GoalsController da quanto salvato in precedenza
  // (vuoto al primo avvio -- fromJson lo gestisce da sé), poi collega
  // ciascun controller al proprio salvataggio: da qui in poi, ogni
  // notifyListeners() scrive subito lo stato aggiornato.
  WidgetsFlutterBinding.ensureInitialized();
  final store = await LocalStore.open();

  final progress = ProgressController.fromJson(store.readProgress());
  final goals = GoalsController.fromJson(store.readGoals());

  progress.addListener(() => store.writeProgress(progress.toJson()));
  goals.addListener(() => store.writeGoals(goals.toJson()));

  runApp(
    AllenamentoApp(
      progress: progress,
      goals: goals,
    ),
  );
}

class AllenamentoApp extends StatelessWidget {
  final ProgressController progress;
  final GoalsController goals;

  const AllenamentoApp({super.key, required this.progress, required this.goals});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Allenamento',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: Colors.blue),
        useMaterial3: true,
      ),
      home: HomeScreen(progress: progress, goals: goals),
    );
  }
}
