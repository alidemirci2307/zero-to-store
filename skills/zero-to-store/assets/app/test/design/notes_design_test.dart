import 'package:{{PACKAGE_NAME}}/core/failure/failure.dart';
import 'package:{{PACKAGE_NAME}}/features/notes/domain/note.dart';
import 'package:{{PACKAGE_NAME}}/features/notes/notes_providers.dart';

import '../support/fakes.dart';
import '../support/screen_shots.dart';

/// One `designTest` per screen and state of the design.
void main() {
  FakeNotes notes([List<String> texts = const []]) => FakeNotes()
    ..saved.addAll([
      for (final (i, text) in texts.indexed) Note(id: '$i', text: text, createdAt: DateTime.utc(2026)),
    ]);

  designTest('notes-empty', overrides: () => [noteRepositoryProvider.overrideWithValue(notes())]);
  designTest(
    'notes-list',
    overrides: () => [
      noteRepositoryProvider.overrideWithValue(notes(['Buy oat milk', 'Call the dentist on Monday', 'Ideas for the trip'])),
    ],
  );
  designTest(
    'notes-offline',
    overrides: () => [noteRepositoryProvider.overrideWithValue(notes()..failure = const OfflineFailure())],
  );
}
