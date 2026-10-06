import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

/// Persistenza locale di `ProgressController`/`GoalsController` (docs/
/// ROADMAP.md punto 2, docs/ARCHITETTURA.md sezione 22).
///
/// Scelta deliberata: `shared_preferences` (storage chiave/valore) invece
/// di sqflite/drift. Non serve nessuna query relazionale qui -- solo
/// salvare e ricaricare due strutture dati modeste (insiemi/mappe di id,
/// pesi, una lista di obiettivi), ciascuna serializzata come una singola
/// stringa JSON sotto una chiave fissa. `shared_preferences` evita uno
/// schema/migrazioni da mantenere per così poco, restando comunque
/// portabile (file system nativo della piattaforma sotto il cofano, non
/// legato a Flutter).
///
/// Questa classe non sa nulla di [ProgressController]/[GoalsController]:
/// prende e restituisce `Map<String, dynamic>` già pronte per
/// `jsonEncode`/`jsonDecode`, lasciando a `toJson`/`fromJson` di ciascun
/// controller la conoscenza della propria forma. Collegata da
/// `main.dart`, non dai controller stessi -- mantiene
/// `lib/models/*.dart` liberi da dipendenze di persistenza (stesso
/// principio "pure function of input" del resto del progetto).
class LocalStore {
  static const _progressKey = 'progress_v1';
  static const _goalsKey = 'goals_v1';

  final SharedPreferences _prefs;

  LocalStore(this._prefs);

  static Future<LocalStore> open() async {
    return LocalStore(await SharedPreferences.getInstance());
  }

  Map<String, dynamic> readProgress() => _readJson(_progressKey);

  Future<void> writeProgress(Map<String, dynamic> json) =>
      _writeJson(_progressKey, json);

  Map<String, dynamic> readGoals() => _readJson(_goalsKey);

  Future<void> writeGoals(Map<String, dynamic> json) =>
      _writeJson(_goalsKey, json);

  /// Elenco vuoto `{}` sia quando non c'è ancora nulla di salvato (primo
  /// avvio) sia quando il contenuto salvato è corrotto o illeggibile
  /// (es. da una versione futura incompatibile del formato): in nessuno
  /// dei due casi l'avvio dell'app deve fallire, torna semplicemente lo
  /// stato di partenza che i `fromJson` dei controller già sanno gestire.
  Map<String, dynamic> _readJson(String key) {
    final raw = _prefs.getString(key);
    if (raw == null) return const {};
    try {
      final decoded = jsonDecode(raw);
      return decoded is Map<String, dynamic> ? decoded : const {};
    } on FormatException {
      return const {};
    }
  }

  Future<void> _writeJson(String key, Map<String, dynamic> json) =>
      _prefs.setString(key, jsonEncode(json));
}
