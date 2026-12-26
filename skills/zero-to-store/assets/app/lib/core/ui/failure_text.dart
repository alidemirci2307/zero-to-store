import '../../l10n/gen/app_localizations.dart';
import '../failure/failure.dart';

/// Failure -> a sentence people understand. A new kind of failure does not compile without a text.
extension FailureText on Failure {
  String text(AppLocalizations l10n) => switch (this) {
    OfflineFailure() => l10n.errorOffline,
    TimeoutFailure() => l10n.errorTimeout,
    ServerFailure() => l10n.errorServer,
    NoAccessFailure() => l10n.errorNoAccess,
    NotFoundFailure() => l10n.errorNotFound,
    InvalidInput() || UnexpectedFailure() => l10n.errorUnexpected,
  };
}
