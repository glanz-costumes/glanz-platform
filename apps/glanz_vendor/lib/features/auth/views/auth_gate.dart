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
    // Fast path: no session => show login immediately, no loading
    final hasSession = Supabase.instance.client.auth.currentSession != null;
    if (!hasSession) {
      _initialCheckCompleted = true;
      return;
    }
    // Has session: validate with timeout (max 2.5s)
    WidgetsBinding.instance.addPostFrameCallback((_) => _runAuthCheck());
  }

  Future<void> _runAuthCheck() async {
    if (!mounted) return;
    try {
      await ref.read(vendorAuthControllerProvider.notifier).checkUser().timeout(
        const Duration(seconds: 2),
      );
    } on TimeoutException {
      ref.read(vendorAuthControllerProvider.notifier).resetToLoggedOut();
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

