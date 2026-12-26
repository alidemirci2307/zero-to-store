/// Errors the app survives but the team must see. The Crashlytics version lives in the data
/// layer of the project and is wired in `main.dart` (RULES Section 14.2).
abstract interface class ErrorReporter {
  void report(Object error, StackTrace stack, {required String where, bool fatal = false});
}

/// Used until Crashlytics is connected, and in tests.
final class SilentErrorReporter implements ErrorReporter {
  const SilentErrorReporter();
  @override
  void report(Object error, StackTrace stack, {required String where, bool fatal = false}) {}
}
