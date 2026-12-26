import '../../../core/result/result.dart';
import 'note.dart';

/// What the feature needs, not how it is done. The data layer implements it.
abstract interface class NoteRepository {
  /// Newest first.
  Future<Result<List<Note>>> all();
  Future<Result<void>> add(Note note);
}
