import '../failure/failure.dart';

/// What every repository and use case returns: a value or a [Failure], never an exception.
/// The compiler makes the caller handle both.
sealed class Result<T> {
  const Result();
}

final class Ok<T> extends Result<T> {
  const Ok(this.value);
  final T value;
}

final class Err<T> extends Result<T> {
  const Err(this.failure);
  final Failure failure;
}
