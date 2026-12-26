import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:{{PACKAGE_NAME}}/core/analytics/analytics.dart';
import 'package:{{PACKAGE_NAME}}/core/core_providers.dart';
import 'package:{{PACKAGE_NAME}}/core/failure/failure.dart';
import 'package:{{PACKAGE_NAME}}/features/notes/domain/note.dart';
import 'package:{{PACKAGE_NAME}}/features/notes/notes_providers.dart';

import '../../support/fakes.dart';
import '../../support/pump_app.dart';

void main() {
  late FakeNotes notes;
  late RecordingSink sink;
  setUp(() {
    notes = FakeNotes();
    sink = RecordingSink();
  });

  Future<void> open(WidgetTester tester, {Size size = const Size(390, 844), double textScale = 1}) => pumpApp(
    tester,
    size: size,
    textScale: textScale,
    overrides: [
      noteRepositoryProvider.overrideWithValue(notes),
      analyticsProvider.overrideWithValue(Analytics(sink, consent: AnalyticsConsent.granted)),
    ],
  );
  final button = find.byType(FilledButton);

  testWidgets('happy: a new note appears and the field is cleared', (tester) async {
    await open(tester);
    await tester.pumpAndSettle();
    expect(find.text('Your first note starts here.'), findsOneWidget);
    await tester.enterText(find.byType(TextField), 'milk');
    await tester.tap(button);
    await tester.pumpAndSettle();
    expect(find.widgetWithText(ListTile, 'milk'), findsOneWidget);
    expect(tester.widget<TextField>(find.byType(TextField)).controller!.text, isEmpty);
    expect(sink.events.map((e) => e.$1), ['note_add_started', 'note_add_completed']);
  });

  testWidgets('edge: loading is shown until the notes arrive', (tester) async {
    notes.gate = Completer();
    await open(tester);
    await tester.pump();
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
    notes.gate!.complete();
    await tester.pumpAndSettle();
    expect(find.byType(CircularProgressIndicator), findsNothing);
  });

  testWidgets('edge: a double tap saves once', (tester) async {
    await open(tester);
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), 'milk');
    notes.gate = Completer();
    await tester.tap(button);
    await tester.tap(button);
    notes.gate!.complete();
    await tester.pumpAndSettle();
    expect(notes.saved, hasLength(1));
  });

  testWidgets('edge: smallest phone with 200% text does not overflow and meets the tap and contrast guidelines', (tester) async {
    notes.saved.add(Note(id: '1', text: 'Donaudampfschifffahrtsgesellschaft ' * 5, createdAt: DateTime.utc(2026)));
    await open(tester, size: const Size(320, 568), textScale: 2);
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
    await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
    await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));
    await expectLater(tester, meetsGuideline(textContrastGuideline));
  });

  testWidgets('negative: offline shows a clear text, and retry works', (tester) async {
    notes.failure = const OfflineFailure();
    await open(tester);
    await tester.pumpAndSettle();
    expect(find.textContaining('You are offline'), findsOneWidget);
    notes.failure = null;
    await tester.tap(find.text('Try again'));
    await tester.pumpAndSettle();
    expect(find.text('Your first note starts here.'), findsOneWidget);
  });

  testWidgets('negative: a failed save keeps the text, saves nothing and logs the reason', (tester) async {
    await open(tester);
    await tester.pumpAndSettle();
    notes.failure = const TimeoutFailure();
    await tester.enterText(find.byType(TextField), 'milk');
    await tester.tap(button);
    await tester.pumpAndSettle();
    expect(find.textContaining('taking too long'), findsOneWidget);
    expect(find.text('milk'), findsOneWidget);
    expect(notes.saved, isEmpty);
    expect(sink.events.last.$1, 'note_add_failed');
    expect(sink.events.last.$2, {'error_code': 'timeout'});
  });

  testWidgets('negative: an empty note is refused at the field', (tester) async {
    await open(tester);
    await tester.pumpAndSettle();
    await tester.tap(button);
    await tester.pumpAndSettle();
    expect(find.text('Write something first.'), findsOneWidget);
  });
}
