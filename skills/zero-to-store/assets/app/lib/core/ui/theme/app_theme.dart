import 'package:flutter/material.dart';

import 'tokens.dart';

abstract final class AppTheme {
  static final light = _build(
    const ColorScheme.light(
      primary: AppColors.accent,
      onPrimary: AppColors.onAccent,
      surface: AppColors.paper,
      onSurface: AppColors.ink,
      error: AppColors.danger,
    ),
  );

  static final dark = _build(
    const ColorScheme.dark(
      primary: AppColors.nightAccent,
      onPrimary: AppColors.nightOnAccent,
      surface: AppColors.night,
      onSurface: AppColors.nightInk,
      error: AppColors.nightDanger,
    ),
  );

  static ThemeData _build(ColorScheme colors) => ThemeData(
    colorScheme: colors,
    scaffoldBackgroundColor: colors.surface,
    inputDecorationTheme: const InputDecorationTheme(
      border: OutlineInputBorder(borderRadius: AppRadius.card),
    ),
  );
}
