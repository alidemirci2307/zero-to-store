import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart' show Override;
import 'package:flutter_test/flutter_test.dart';
import 'package:{{PACKAGE_NAME}}/app/app.dart';
import 'package:{{PACKAGE_NAME}}/l10n/gen/app_localizations.dart';

/// One way a screen can look.
class Look {
  const Look(this.name, this.size, {this.dark = false, this.textScale = 1});
  final String name;
  final Size size;
  final bool dark;
  final double textScale;
}

/// The looks of RULES Section 3.13. The phone is the size of the artboards.
const looks = [
  Look('phone', Size(390, 844)),
  Look('phone-dark', Size(390, 844), dark: true),
  Look('small', Size(320, 568)),
  Look('large-text', Size(390, 844), textScale: 2),
  Look('tablet', Size(834, 1194)),
];

/// Tests every look of a screen in every language: nothing overflows, contrast and touch sizes are
/// right. With `--update-goldens` it also writes the pictures for the comparison with the design:
///   flutter test test/design --update-goldens   ->  build/design/`screen`-`look`-`language`.png
void designTest(String screen, {List<Override> Function()? overrides, Future<void> Function(WidgetTester)? prepare}) {
  setUpAll(_loadFonts);
  for (final locale in AppLocalizations.supportedLocales) {
    for (final look in looks) {
      testWidgets('$screen · ${look.name} · $locale', (tester) async {
        final view = tester.view
          ..devicePixelRatio = 1
          ..physicalSize = look.size;
        addTearDown(view.reset);
        tester.platformDispatcher
          ..localesTestValue = [locale]
          ..platformBrightnessTestValue = look.dark ? Brightness.dark : Brightness.light
          ..textScaleFactorTestValue = look.textScale;
        addTearDown(tester.platformDispatcher.clearAllTestValues);

        final picture = GlobalKey();
        await tester.pumpWidget(
          RepaintBoundary(
            key: picture,
            child: ProviderScope(retry: (_, _) => null, overrides: overrides?.call() ?? [], child: const App()),
          ),
        );
        await tester.pumpAndSettle();
        await prepare?.call(tester);
        if (autoUpdateGoldenFiles) await _save(tester, picture, '$screen-${look.name}-$locale');

        expect(tester.takeException(), isNull);
        await expectLater(tester, meetsGuideline(textContrastGuideline));
        await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
        await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));
      });
    }
  }
}

Future<void> _save(WidgetTester tester, GlobalKey key, String name) => tester.runAsync(() async {
  final boundary = key.currentContext!.findRenderObject()! as RenderRepaintBoundary;
  final image = await boundary.toImage(pixelRatio: 2);
  final bytes = await image.toByteData(format: ui.ImageByteFormat.png);
  image.dispose();
  File('build/design/$name.png')
    ..parent.createSync(recursive: true)
    ..writeAsBytesSync(bytes!.buffer.asUint8List());
});

/// Without this, tests draw every letter as a box: the app's own fonts, and Roboto of the SDK.
Future<void> _loadFonts() async {
  final manifest = jsonDecode(await rootBundle.loadString('FontManifest.json')) as List<Object?>;
  for (final entry in manifest) {
    if (entry case {'family': final String family, 'fonts': final List<Object?> fonts}) {
      final loader = FontLoader(family);
      for (final font in fonts) {
        if (font case {'asset': final String asset}) loader.addFont(rootBundle.load(asset));
      }
      await loader.load();
    }
  }
  final sdk = Directory('${Platform.environment['FLUTTER_ROOT']}/bin/cache/artifacts/material_fonts');
  final roboto = FontLoader('Roboto');
  for (final file in sdk.listSync().whereType<File>().where((f) => f.path.contains('Roboto-'))) {
    roboto.addFont(Future.value(ByteData.sublistView(file.readAsBytesSync())));
  }
  await roboto.load();
}
