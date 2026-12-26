import '../../../core/failure/failure.dart';
import '../../../core/result/result.dart';
import 'note.dart';
import 'note_repository.dart';

enum NoteProblem { empty, tooLong }

/// One use case, one public method. Clock and id come from outside, so tests control them.
class AddNote {
  const AddNote(this._notes, {required this.now, required this.newId});

  static const maxLength = 280;

  final NoteRepository _notes;
  final DateTime Function() now;
  final String Function() newId;

  Future<Result<Note>> call(String input) async {
    final text = input.trim();
    if (text.isEmpty) return const Err(InvalidInput(NoteProblem.empty));
    if (text.runes.length > maxLength) return const Err(InvalidInput(NoteProblem.tooLong));
    final note = Note(id: newId(), text: text, createdAt: now());
    return switch (await _notes.add(note)) {
      Ok() => Ok(note),
      Err(:final failure) => Err(failure),
    };
  }
}
