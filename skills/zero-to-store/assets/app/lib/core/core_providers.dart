import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'analytics/analytics.dart';
import 'failure/failure.dart';
import 'monitoring/error_reporter.dart';
import 'storage/key_value_store.dart';
import 'storage/prefs_store.dart';

/// The services every feature may use. `main.dart` overrides them with the real ones.
final analyticsProvider = Provider<Analytics>((_) => Analytics(const NoAnalyticsSink()));
final errorReporterProvider = Provider<ErrorReporter>((_) => const SilentErrorReporter());
final keyValueStoreProvider = Provider<KeyValueStore>((_) => PrefsStore());

/// Two quick tries for connection problems, none for the rest. Riverpod's own default repeats for
/// about 38 seconds and shows "loading" all that time (RULES Section 4.3).
Duration? appRetry(int count, Object error) {
  final worthIt = error is OfflineFailure || error is TimeoutFailure;
  return worthIt && count < 2 ? Duration(milliseconds: 300 * (count + 1)) : null;
}
