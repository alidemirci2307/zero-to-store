import '../domain/note.dart';

/// The stored shape. It may change without touching the domain.
Map<String, Object?> noteToJson(Note note) => {
  'id': note.id,
  'text': note.text,
  'created_at': note.createdAt.toUtc().toIso8601String(),
};

/// Throws a [FormatException] when the data is not a note.
Note noteFromJson(Object? json) {
  if (json case {'id': final String id, 'text': final String text, 'created_at': final String createdAt}) {
    return Note(id: id, text: text, createdAt: DateTime.parse(createdAt));
  }
  throw const FormatException('not a note');
}
