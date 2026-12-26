import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/failure/failure.dart';
import '../../../core/ui/app_button.dart';
import '../../../core/ui/app_text_field.dart';
import '../../../core/ui/async_view.dart';
import '../../../core/ui/failure_text.dart';
import '../../../core/ui/theme/tokens.dart';
import '../../../l10n/gen/app_localizations.dart';
import '../domain/add_note.dart';
import 'notes_controller.dart';

class NotesScreen extends ConsumerStatefulWidget {
  const NotesScreen({super.key});

  @override
  ConsumerState<NotesScreen> createState() => _NotesScreenState();
}

class _NotesScreenState extends ConsumerState<NotesScreen> {
  final _input = TextEditingController();
  Failure? _failure;
  bool _busy = false;

  @override
  void dispose() {
    _input.dispose();
    super.dispose();
  }

  Future<void> _add() async {
    setState(() => _busy = true);
    final failure = await ref.read(notesControllerProvider.notifier).add(_input.text);
    if (!mounted) return;
    setState(() {
      _busy = false;
      _failure = failure;
    });
    if (failure == null) _input.clear(); // on an error the text stays, so nothing is typed twice
  }

  String? _errorText(AppLocalizations l10n) => switch (_failure) {
    null => null,
    InvalidInput(reason: NoteProblem.empty) => l10n.notesErrorEmpty,
    InvalidInput(reason: NoteProblem.tooLong) => l10n.notesErrorTooLong(AddNote.maxLength),
    final other => other.text(l10n),
  };

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(l10n.appTitle)),
      body: SafeArea(
        child: Column(
          children: [
            Expanded(
              child: AsyncView(
                value: ref.watch(notesControllerProvider),
                isEmpty: (notes) => notes.isEmpty,
                emptyText: l10n.notesEmpty,
                onRetry: () => ref.invalidate(notesControllerProvider),
                builder: (notes) => ListView.builder(
                  itemCount: notes.length,
                  itemBuilder: (_, i) => ListTile(key: ValueKey(notes[i].id), title: Text(notes[i].text)),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(AppSpacing.m),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: AppSpacing.s,
                children: [
                  AppTextField(controller: _input, label: l10n.notesInputLabel, errorText: _errorText(l10n)),
                  AppButton(label: l10n.notesAdd, busy: _busy, onPressed: _add),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
