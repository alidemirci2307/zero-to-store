/// Everything that can go wrong, in the app's own words. The data layer turns exceptions into
/// these; the UI turns them into translated texts (`core/ui/failure_text.dart`).
sealed class Failure implements Exception {
  const Failure();

  /// Goes into the `x_failed` analytics event (RULES Section 14.5). Never contains user data.
  String get code;
}

final class OfflineFailure extends Failure {
  const OfflineFailure();
  @override
  String get code => 'offline';
}

final class TimeoutFailure extends Failure {
  const TimeoutFailure();
  @override
  String get code => 'timeout';
}

final class ServerFailure extends Failure {
  const ServerFailure();
  @override
  String get code => 'server';
}

final class NoAccessFailure extends Failure {
  const NoAccessFailure();
  @override
  String get code => 'no_access';
}

final class NotFoundFailure extends Failure {
  const NotFoundFailure();
  @override
  String get code => 'not_found';
}

/// The input was refused. [reason] is an enum of the feature, so each feature words it itself.
final class InvalidInput<R extends Enum> extends Failure {
  const InvalidInput(this.reason);
  final R reason;
  @override
  String get code => 'invalid_${reason.name}';
}

final class UnexpectedFailure extends Failure {
  const UnexpectedFailure();
  @override
  String get code => 'unexpected';
}
