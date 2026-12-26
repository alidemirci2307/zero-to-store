import 'package:flutter_test/flutter_test.dart';
import 'package:{{PACKAGE_NAME}}/core/failure/failure.dart';
import 'package:{{PACKAGE_NAME}}/core/result/result.dart';
import 'package:{{PACKAGE_NAME}}/features/notes/domain/add_note.dart';
import 'package:{{PACKAGE_NAME}}/features/notes/domain/note.dart';

import '../../support/fakes.dart';

void main() {
  late FakeNotes notes;
  late AddNote add;
  setUp(() {
    notes = FakeNotes();
    add = AddNote(notes, now: () => DateTime.utc(2028, 2, 29), newId: () => 'n1');
  });

  Matcher failsWith(NoteProblem problem) =>
      isA<Err<Note>>().having((e) => e.failure, 'failure', isA<InvalidInput<NoteProblem>>().having((f) => f.reason, 'reason', problem));

  test('happy: the trimmed text is saved with its id and date', () async {
    expect(await add('  milk '), isA<Ok<Note>>());
    expect((notes.saved.single.text, notes.saved.single.id, notes.saved.single.createdAt), ('milk', 'n1', DateTime.utc(2028, 2, 29)));
  });

  test('edge: the longest text is accepted; an emoji counts as one', () async {
    expect(await add('😀' * AddNote.maxLength), isA<Ok<Note>>());
  });

  test('negative: one character too many is refused and nothing is saved', () async {
    expect(await add('a' * (AddNote.maxLength + 1)), failsWith(NoteProblem.tooLong));
    expect(notes.saved, isEmpty);
  });

  test('negative: empty and blank texts are refused and nothing is saved', () async {
    for (final text in ['', '   ', '\n\t']) {
      expect(await add(text), failsWith(NoteProblem.empty));
    }
    expect(notes.saved, isEmpty);
  });

  test('negative: a failure of the repository is passed on', () async {
    notes.failure = const OfflineFailure();
    expect(await add('milk'), isA<Err<Note>>().having((e) => e.failure, 'failure', isA<OfflineFailure>()));
  });
}
