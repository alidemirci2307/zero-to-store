import 'package:flutter/material.dart';

import 'theme/tokens.dart';

/// The app's main button. While [busy] it cannot be pressed again, so a double tap is one action.
class AppButton extends StatelessWidget {
  const AppButton({super.key, required this.label, required this.onPressed, this.busy = false});

  final String label;
  final VoidCallback? onPressed;
  final bool busy;

  @override
  Widget build(BuildContext context) => FilledButton(
    onPressed: busy ? null : onPressed,
    style: FilledButton.styleFrom(minimumSize: const Size(64, 52)),
    child: AnimatedSwitcher(
      duration: AppMotion.of(context, AppMotion.quick),
      child: busy
          ? SizedBox.square(
              dimension: 22,
              child: CircularProgressIndicator(strokeWidth: 2.5, semanticsLabel: label),
            )
          : Text(label, textAlign: TextAlign.center),
    ),
  );
}
