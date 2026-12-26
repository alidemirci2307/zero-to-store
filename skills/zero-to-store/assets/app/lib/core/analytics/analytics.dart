/// Where events go. The Firebase version is wired in `main.dart`.
abstract interface class AnalyticsSink {
  void send(String event, Map<String, Object> parameters);
}

enum AnalyticsConsent {
  /// Not asked yet: nothing is sent.
  unknown,
  granted,
  denied,

  /// The market's law does not ask for consent.
  notRequired,
}

/// The only way features send events. Without consent nothing leaves the phone, and nothing is
/// kept for later either (RULES Section 14.11).
class Analytics {
  Analytics(this._sink, {this.consent = AnalyticsConsent.unknown});

  final AnalyticsSink _sink;
  AnalyticsConsent consent;

  bool get _allowed => consent == AnalyticsConsent.granted || consent == AnalyticsConsent.notRequired;

  void log(String event, [Map<String, Object> parameters = const {}]) {
    if (_allowed) _sink.send(event, parameters);
  }
}

final class NoAnalyticsSink implements AnalyticsSink {
  const NoAnalyticsSink();
  @override
  void send(String event, Map<String, Object> parameters) {}
}
