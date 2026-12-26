import 'package:flutter_test/flutter_test.dart';
import 'package:{{PACKAGE_NAME}}/core/version/app_version.dart';

void main() {
  UpdateStatus status(String current, {String? min, String? latest}) =>
      updateStatus(current: current, minimum: min, latest: latest);

  test('happy: the newest version is up to date', () {
    expect(status('2.0.0', min: '1.0.0', latest: '2.0.0'), UpdateStatus.upToDate);
  });

  test('edge: exactly the minimum is open, one below is blocked, one above is open', () {
    expect(status('1.2.3', min: '1.2.3'), UpdateStatus.upToDate);
    expect(status('1.2.2', min: '1.2.3'), UpdateStatus.updateRequired);
    expect(status('1.2.4', min: '1.2.3'), UpdateStatus.upToDate);
  });

  test('edge: numbers, not text: 1.10.0 is newer than 1.9.0', () {
    expect(status('1.10.0', min: '1.9.0'), UpdateStatus.upToDate);
    expect(status('1.9.0', latest: '1.10.0'), UpdateStatus.updateAvailable);
  });

  test('negative: a missing or broken setting never blocks anybody', () {
    for (final broken in [null, '', 'abc', '1.2', '1.2.3.4', '-1.0.0', '99999999999999999999.0.0']) {
      expect(status('1.0.0', min: broken, latest: broken), UpdateStatus.upToDate, reason: '$broken');
    }
    expect(status('dev', min: '9.0.0'), UpdateStatus.upToDate);
  });
}
