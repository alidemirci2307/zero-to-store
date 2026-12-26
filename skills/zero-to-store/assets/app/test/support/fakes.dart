import 'dart:async';

import 'package:{{PACKAGE_NAME}}/core/analytics/analytics.dart';
import 'package:{{PACKAGE_NAME}}/core/failure/failure.dart';
import 'package:{{PACKAGE_NAME}}/core/monitoring/error_reporter.dart';
import 'package:{{PACKAGE_NAME}}/core/result/result.dart';
import 'package:{{PACKAGE_NAME}}/core/storage/key_value_store.dart';
import 'package:{{PACKAGE_NAME}}/features/notes/domain/note.dart';
import 'package:{{PACKAGE_NAME}}/features/notes/domain/note_repository.dart';

class MemoryStore implements KeyValueStore {
  final Map<String, String> data = {};
  bool broken = false;

  @override
  Future<String?> read(String key) async => broken ? throw StateError('disk') : data[key];

  @override
  Future<void> write(String key, String value) async {
    if (broken) throw StateError('disk');
    data[key] = value;
  }
}

class RecordingReporter implements ErrorReporter {
  final List<String> places = [];
  @override
  void report(Object error, StackTrace stack, {required String where, bool fatal = false}) => places.add(where);
}

class RecordingSink implements AnalyticsSink {
  final List<(String, Map<String, Object>)> events = [];
  @override
  void send(String event, Map<String, Object> parameters) => events.add((event, parameters));
}

/// A repository the test controls: it can fail and it can be made to wait.
class FakeNotes implements NoteRepository {
  final List<Note> saved = [];
  Failure? failure;
  Completer<void>? gate;

  Future<Result<T>> _answer<T>(T Function() value) async {
    await gate?.future;
    final problem = failure;
    return problem == null ? Ok(value()) : Err(problem);
  }

  @override
  Future<Result<List<Note>>> all() => _answer(() => [...saved]);

  @override
  Future<Result<void>> add(Note note) => _answer(() => saved.insert(0, note));
}
