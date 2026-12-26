import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../l10n/gen/app_localizations.dart';
import '../failure/failure.dart';
import 'app_button.dart';
import 'failure_text.dart';
import 'theme/tokens.dart';

/// Loading, empty, error and content in one place, so no screen forgets a state (RULES Section 4.2).
class AsyncView<T> extends StatelessWidget {
  const AsyncView({
    super.key,
    required this.value,
    required this.isEmpty,
    required this.emptyText,
    required this.onRetry,
    required this.builder,
  });

  final AsyncValue<T> value;
  final bool Function(T data) isEmpty;
  final String emptyText;
  final VoidCallback onRetry;
  final Widget Function(T data) builder;

  @override
  Widget build(BuildContext context) => switch (value) {
    AsyncValue(:final value?) when isEmpty(value) => _Message(text: emptyText),
    AsyncValue(:final value?) => builder(value),
    AsyncValue(:final error?) => _Message(
      text: (error is Failure ? error : const UnexpectedFailure()).text(AppLocalizations.of(context)),
      onRetry: onRetry,
    ),
    _ => const Center(child: CircularProgressIndicator()),
  };
}

class _Message extends StatelessWidget {
  const _Message({required this.text, this.onRetry});
  final String text;
  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) => Center(
    child: SingleChildScrollView(
      padding: const EdgeInsets.all(AppSpacing.l),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        spacing: AppSpacing.m,
        children: [
          Text(text, textAlign: TextAlign.center, style: Theme.of(context).textTheme.titleMedium),
          if (onRetry != null) AppButton(label: AppLocalizations.of(context).retry, onPressed: onRetry),
        ],
      ),
    ),
  );
}
