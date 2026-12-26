import 'package:flutter_test/flutter_test.dart';
import 'package:{{PACKAGE_NAME}}/core/result/result.dart';
import 'package:{{PACKAGE_NAME}}/features/notes/data/local_note_repository.dart';
import 'package:{{PACKAGE_NAME}}/features/notes/domain/note.dart';

import '../../support/fakes.dart';

void main() {
  late MemoryStore store;
  late RecordingReporter errors;
  late LocalNoteRepository repository;
  setUp(() {
    store = MemoryStore();
    errors = RecordingReporter();
    repository = LocalNoteRepository(store, errors);
  });

  Note note(String text) => Note(id: text, text: text, createdAt: DateTime.utc(2026));
  Future<List<String>> texts() async => switch (await repository.all()) {
    Ok(:final value) => [for (final n in value) n.text],
    Err() => fail('expected notes'),
  };

  test('happy: notes come back newest first, special characters unchanged', () async {
    await repository.add(note('one'));
    await repository.add(note('İı "👨‍👩‍👧" مرحبا'));
    expect(await texts(), ['İı "👨‍👩‍👧" مرحبا', 'one']);
  });

  test('edge: nothing stored yet gives an empty list', () async => expect(await texts(), isEmpty));

  test('edge: two adds at the same time are both kept', () async {
    await Future.wait([repository.add(note('a')), repository.add(note('b'))]);
    expect(await texts(), unorderedEquals(['a', 'b']));
  });

  test('negative: damaged data is reported, kept aside and does not lock people out', () async {
    for (final damaged in ['{', '{"a":1}', '[{"id":1}]', '[{"id":"1","text":"x","created_at":"soon"}]']) {
      store.data[LocalNoteRepository.key] = damaged;
      expect(await texts(), isEmpty, reason: damaged);
      expect(store.data['${LocalNoteRepository.key}.damaged'], damaged);
    }
    expect(errors.places, List.filled(4, 'notes.read'));
  });

  test('negative: a broken disk is a failure, not a crash, and the next add works', () async {
    store.broken = true;
    expect(await repository.all(), isA<Err<List<Note>>>());
    expect(await repository.add(note('lost')), isA<Err<void>>());
    store.broken = false;
    expect(await repository.add(note('kept')), isA<Ok<void>>());
    expect(await texts(), ['kept']);
  });
}
