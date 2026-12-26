import 'package:flutter/widgets.dart';

// STARTER TOKENS: plain on purpose. Replace every value with the approved design and delete this line;
// `check-architecture.mjs` fails as long as it is here and the app has a screen of its own.

/// The single source of the design (RULES Section 3.6). Screens never write a color, size or
/// duration of their own.
abstract final class AppColors {
  static const ink = Color(0xFF1B1B1B);
  static const paper = Color(0xFFFFFFFF);
  static const accent = Color(0xFF3A3A3A);
  static const onAccent = Color(0xFFFFFFFF);
  static const danger = Color(0xFFB3261E);
  static const night = Color(0xFF121212);
  static const nightInk = Color(0xFFEDEDED);
  static const nightAccent = Color(0xFFD6D6D6);
  static const nightOnAccent = Color(0xFF1B1B1B);
  static const nightDanger = Color(0xFFF2B8B5);
}

abstract final class AppSpacing {
  static const double s = 8;
  static const double m = 16;
  static const double l = 24;
  static const double xl = 40;
}

abstract final class AppRadius {
  static const card = BorderRadius.all(Radius.circular(20));
}

abstract final class AppMotion {
  static const quick = Duration(milliseconds: 160);
  static const calm = Duration(milliseconds: 320);
  static const curve = Curves.easeOutCubic;

  /// Zero when the person asked the system for less motion.
  static Duration of(BuildContext context, Duration duration) =>
      MediaQuery.disableAnimationsOf(context) ? Duration.zero : duration;
}
