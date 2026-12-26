import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/core_providers.dart';
import 'data/local_note_repository.dart';
import 'domain/add_note.dart';
import 'domain/note_repository.dart';

/// The composition root of the feature: the only file that knows both the domain and the data
/// layer. Moving the notes to a server changes one line here.
final noteRepositoryProvider = Provider<NoteRepository>(
  (ref) => LocalNoteRepository(ref.watch(keyValueStoreProvider), ref.watch(errorReporterProvider)),
);

final addNoteProvider = Provider<AddNote>(
  (ref) => AddNote(
    ref.watch(noteRepositoryProvider),
    now: DateTime.now,
    newId: () => DateTime.now().microsecondsSinceEpoch.toRadixString(36),
  ),
);
