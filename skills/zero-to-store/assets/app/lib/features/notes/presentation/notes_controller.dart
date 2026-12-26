import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/core_providers.dart';
import '../../../core/failure/failure.dart';
import '../../../core/result/result.dart';
import '../domain/note.dart';
import '../notes_providers.dart';

final notesControllerProvider = AsyncNotifierProvider<NotesController, List<Note>>(NotesController.new);

class NotesController extends AsyncNotifier<List<Note>> {
  bool _adding = false;

  @override
  Future<List<Note>> build() async => switch (await ref.watch(noteRepositoryProvider).all()) {
    Ok(:final value) => value,
    Err(:final failure) => throw failure,
  };

  /// Null when the note was added, or when an add is already running.
  Future<Failure?> add(String text) async {
    if (_adding) return null;
    _adding = true;
    final analytics = ref.read(analyticsProvider)..log('note_add_started');
    try {
      switch (await ref.read(addNoteProvider)(text)) {
        case Ok(value: final note):
          analytics.log('note_add_completed');
          if (ref.mounted) state = AsyncData([note, ...?state.value]);
          return null;
        case Err(:final failure):
          analytics.log('note_add_failed', {'error_code': failure.code});
          return failure;
      }
    } finally {
      _adding = false;
    }
  }
}
