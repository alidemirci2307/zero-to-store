import 'dart:convert';

import '../../../core/failure/failure.dart';
import '../../../core/monitoring/error_reporter.dart';
import '../../../core/result/result.dart';
import '../../../core/storage/key_value_store.dart';
import '../domain/note.dart';
import '../domain/note_repository.dart';
import 'note_json.dart';

final class LocalNoteRepository implements NoteRepository {
  LocalNoteRepository(this._store, this._errors);

  static const key = 'notes.v1';

  final KeyValueStore _store;
  final ErrorReporter _errors;
  Future<void> _lastWrite = Future.value();

  @override
  Future<Result<List<Note>>> all() => _guard('notes.all', _read);

  @override
  Future<Result<void>> add(Note note) => _guard('notes.add', () {
    // One write after the other: two quick adds must not overwrite each other
    final write = _lastWrite.then((_) async {
      final notes = [note, ...await _read()];
      await _store.write(key, jsonEncode(notes.map(noteToJson).toList()));
    });
    _lastWrite = write.catchError((_) {});
    return write;
  });

  Future<List<Note>> _read() async {
    final text = await _store.read(key);
    if (text == null) return [];
    try {
      return (jsonDecode(text) as List<Object?>).map(noteFromJson).toList();
    } on Object catch (error, stack) {
      // Damaged data must not lock people out: report it, keep a copy, start again
      _errors.report(error, stack, where: 'notes.read');
      await _store.write('$key.damaged', text);
      return [];
    }
  }

  // The only place of this class where exceptions become failures
  Future<Result<T>> _guard<T>(String where, Future<T> Function() action) async {
    try {
      return Ok(await action());
    } on Object catch (error, stack) {
      _errors.report(error, stack, where: where);
      return const Err(UnexpectedFailure());
    }
  }
}
