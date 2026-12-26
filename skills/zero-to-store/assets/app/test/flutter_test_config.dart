import 'dart:async';

import 'package:leak_tracker_flutter_testing/leak_tracker_flutter_testing.dart';

/// Runs before every test file. A controller, focus node, image or animation that a screen creates and never
/// disposes fails the test, so memory leaks are found before a user's phone gets slow (RULES.md Section 4.5).
Future<void> testExecutable(FutureOr<void> Function() testMain) async {
  LeakTesting.enable();
  LeakTesting.settings = LeakTesting.settings.withTrackedAll();
  await testMain();
}
