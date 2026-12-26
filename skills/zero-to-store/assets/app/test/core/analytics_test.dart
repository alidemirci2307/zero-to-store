import 'package:flutter_test/flutter_test.dart';
import 'package:{{PACKAGE_NAME}}/core/analytics/analytics.dart';

import '../support/fakes.dart';

void main() {
  late RecordingSink sink;
  setUp(() => sink = RecordingSink());

  for (final consent in [AnalyticsConsent.granted, AnalyticsConsent.notRequired]) {
    test('happy: ${consent.name} sends the event', () {
      Analytics(sink, consent: consent).log('a', {'b': 1});
      expect(sink.events.single.$1, 'a');
    });
  }

  for (final consent in [AnalyticsConsent.unknown, AnalyticsConsent.denied]) {
    test('negative: ${consent.name} sends nothing', () {
      Analytics(sink, consent: consent).log('a');
      expect(sink.events, isEmpty);
    });
  }

  test('edge: a later yes does not send what happened before it', () {
    final analytics = Analytics(sink)..log('before');
    analytics.consent = AnalyticsConsent.granted;
    analytics.log('after');
    expect(sink.events.map((e) => e.$1), ['after']);
  });
}
