import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../features/notes/presentation/notes_screen.dart';

abstract final class AppRoutes {
  static const home = '/';
}

final routerProvider = Provider<GoRouter>((ref) {
  final router = GoRouter(
    routes: [GoRoute(path: AppRoutes.home, builder: (_, _) => const NotesScreen())],
    // A broken or old deep link leads home, never to an error page (RULES Section 9.4)
    onException: (_, _, router) => router.go(AppRoutes.home),
  );
  ref.onDispose(router.dispose);
  return router;
});
