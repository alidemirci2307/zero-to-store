import 'package:flutter_test/flutter_test.dart';
import 'package:{{PACKAGE_NAME}}/core/core_providers.dart';
import 'package:{{PACKAGE_NAME}}/core/failure/failure.dart';

void main() {
  test('happy: a connection problem is tried twice more, within a second', () {
    expect(appRetry(0, const OfflineFailure())! + appRetry(1, const OfflineFailure())!, lessThan(const Duration(seconds: 1)));
  });
  test('edge: no third retry', () => expect(appRetry(2, const TimeoutFailure()), isNull));
  test('negative: other problems are not repeated', () {
    expect(appRetry(0, const NoAccessFailure()), isNull);
    expect(appRetry(0, StateError('bug')), isNull);
  });
}
