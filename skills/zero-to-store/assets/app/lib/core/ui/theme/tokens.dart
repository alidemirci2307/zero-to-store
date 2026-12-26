import 'package:flutter/widgets.dart';

/// The single source of the design (RULES Section 3.6). Replace every value with the tokens of
/// the approved design; screens never write a color, size or duration of their own.
abstract final class AppColors {
  static const ink = Color(0xFF14213D);
  static const paper = Color(0xFFFFFBF2);
  static const accent = Color(0xFFB3401F);
  static const onAccent = Color(0xFFFFFFFF);
  static const danger = Color(0xFFA4161A);
  static const night = Color(0xFF10131A);
  static const nightInk = Color(0xFFF1ECE0);
  static const nightAccent = Color(0xFFFFB59C);
  static const nightOnAccent = Color(0xFF3A0B00);
  static const nightDanger = Color(0xFFFFB4AB);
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
