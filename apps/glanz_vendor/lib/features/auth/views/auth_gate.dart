import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../controllers/vendor_auth_controller.dart';
import '../../dashboard/views/dashboard_shell.dart';
import 'login_screen.dart';

/// Root auth gate that decides whether to show
/// the login screen or the vendor dashboard.
///
/// Fast path: if no session, show login immediately.
/// Otherwise validate session with timeout.
class AuthGate extends ConsumerStatefulWidget {
  const AuthGate({super.key});

  @override
  ConsumerState<AuthGate> createState() => _AuthGateState();
}

class _AuthGateState extends ConsumerState<AuthGate> {
  bool _initialCheckCompleted = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _runInitialAuthCheck());
  }

  /// Restore session from storage, then validate or show login.
  Future<void> _runInitialAuthCheck() async {
    if (!mounted) return;
    try {
      // Poll for session – storage loads async on cold start (check at 0, 80, 180, 330ms)
      Session? session = Supabase.instance.client.auth.currentSession;
      for (final delay in [0, 80, 100, 150]) {
        if (session != null) break;
        if (delay > 0) {
          await Future.delayed(Duration(milliseconds: delay));
          if (!mounted) return;
        }
        session = Supabase.instance.client.auth.currentSession;
      }
      if (!mounted) return;
      if (session == null) {
        setState(() => _initialCheckCompleted = true);
        return;
      }
      // Session present – validate user + membership (retry once on timeout/error)
      final notifier = ref.read(vendorAuthControllerProvider.notifier);
      for (var attempt = 0; attempt < 2; attempt++) {
        if (attempt > 0) {
          await Future.delayed(const Duration(milliseconds: 300));
          if (!mounted) return;
        }
        try {
          await notifier.checkUser().timeout(
            const Duration(seconds: 6),
          );
          if (!mounted) return;
          final state = ref.read(vendorAuthControllerProvider);
          if (state.isVendor) break;
          if (attempt == 1) notifier.resetToLoggedOut();
          break;
        } on TimeoutException {
          if (attempt == 1) notifier.resetToLoggedOut();
        } catch (_) {
          if (attempt == 1) notifier.resetToLoggedOut();
        }
      }
    } catch (_) {
      ref.read(vendorAuthControllerProvider.notifier).resetToLoggedOut();
    }
    if (!mounted) return;
    setState(() => _initialCheckCompleted = true);
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(vendorAuthControllerProvider);

    if (!_initialCheckCompleted) {
      return const Scaffold(
        backgroundColor: Color(0xFFF6F6F7),
        body: Center(
          child: SizedBox(
            width: 28,
            height: 28,
            child: CircularProgressIndicator(strokeWidth: 2.5),
          ),
        ),
      );
    }

    if (authState.isVendor) {
      return const DashboardShell();
    }

    return const LoginScreen();
  }
}

