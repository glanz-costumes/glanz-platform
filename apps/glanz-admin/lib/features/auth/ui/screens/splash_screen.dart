import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:glanz_admin/core/constants/app_constants.dart';
import 'package:glanz_admin/features/auth/logic/auth_provider.dart';
import 'package:provider/provider.dart';

/// Splash screen: shows logo, runs auth check, then redirects to login or dashboard.
/// Has a built-in safety timeout — if auth check doesn't complete in 8 seconds,
/// automatically redirects to login to avoid a permanent blank screen.
class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> {
  bool _redirectDone = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      _startAuthCheck();
    });
  }

  Future<void> _startAuthCheck() async {
    final auth = context.read<AuthProvider>();

    // Start the auth check
    auth.checkAuth();

    // Safety timeout: if auth check hasn't completed in 8 seconds, go to login
    Future.delayed(const Duration(seconds: 8), () {
      if (mounted && !_redirectDone) {
        debugPrint('[Splash] Safety timeout reached — redirecting to login');
        _redirectDone = true;
        context.go('/login');
      }
    });
  }

  void _redirectIfReady(BuildContext context, AuthProvider auth) {
    if (!auth.authCheckDone || _redirectDone) return;
    _redirectDone = true;
    if (auth.isLoggedIn) {
      context.go('/dashboard');
    } else {
      context.go('/login');
    }
  }

  @override
  Widget build(BuildContext context) {
    return Consumer<AuthProvider>(
      builder: (context, auth, child) {
        WidgetsBinding.instance.addPostFrameCallback((_) => _redirectIfReady(context, auth));
        return Scaffold(
          backgroundColor: Theme.of(context).colorScheme.surface,
          body: Center(
            child: CachedNetworkImage(
              imageUrl: AppConstants.logoUrl,
              fit: BoxFit.contain,
              width: 200,
              placeholder: (context, url) => const SizedBox(
                width: 200,
                height: 120,
                child: Center(child: CircularProgressIndicator()),
              ),
              errorWidget: (context, url, error) => Icon(
                Icons.store,
                size: 80,
                color: Theme.of(context).colorScheme.primary,
              ),
            ),
          ),
        );
      },
    );
  }
}
