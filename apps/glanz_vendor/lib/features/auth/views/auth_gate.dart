import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../controllers/vendor_auth_controller.dart';
import '../../dashboard/views/dashboard_shell.dart';
import 'login_screen.dart';

/// Root auth gate that decides whether to show
/// the login screen or the vendor dashboard.
///
/// On app start, it performs a one-time `checkUser`
/// and:
/// - if an authenticated vendor is found -> shows `DashboardShell`
/// - otherwise -> shows `LoginScreen`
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
    // Perform the initial auth check after first frame.
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      if (!mounted) return;
      await ref.read(vendorAuthControllerProvider.notifier).checkUser();
      if (!mounted) return;
      setState(() {
        _initialCheckCompleted = true;
      });
    });
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(vendorAuthControllerProvider);

    // While we haven't finished the first `checkUser`, show a lightweight splash.
    if (!_initialCheckCompleted) {
      return const Scaffold(
        backgroundColor: Color(0xFFF6F6F7),
        body: Center(
          child: SizedBox(
            width: 32,
            height: 32,
            child: CircularProgressIndicator(strokeWidth: 2.5),
          ),
        ),
      );
    }

    // After the initial check:
    // - if vendor -> go directly to dashboard
    // - else -> show login screen
    if (authState.isVendor) {
      return const DashboardShell();
    }

    return const LoginScreen();
  }
}

