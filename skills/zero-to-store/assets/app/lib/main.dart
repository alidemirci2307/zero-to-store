import 'dart:ui';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'app/app.dart';
import 'core/core_providers.dart';
import 'core/monitoring/error_reporter.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  // Replace with the Crashlytics reporter in the base infrastructure phase (RULES Section 14.1)
  const ErrorReporter errors = SilentErrorReporter();
  FlutterError.onError = (details) {
    FlutterError.presentError(details);
    errors.report(details.exception, details.stack ?? StackTrace.current, where: 'flutter', fatal: true);
  };
  PlatformDispatcher.instance.onError = (error, stack) {
    errors.report(error, stack, where: 'platform', fatal: true);
    return true;
  };
  runApp(
    ProviderScope(
      retry: appRetry,
      overrides: [errorReporterProvider.overrideWithValue(errors)],
      child: const App(),
    ),
  );
}
