import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../controllers/auth_controller.dart';

/// Screen to guide the user through email verification and
/// check their current verification status.
class VerifyEmailScreen extends ConsumerStatefulWidget {
  const VerifyEmailScreen({super.key});

  static const routeName = '/auth/verify-email';

  @override
  ConsumerState<VerifyEmailScreen> createState() =>
      _VerifyEmailScreenState();
}

class _VerifyEmailScreenState
    extends ConsumerState<VerifyEmailScreen> {
  bool _isChecking = true;
  bool _isVerified = false;
  String? _email;

  @override
  void initState() {
    super.initState();
    _checkStatus();
  }

  Future<void> _checkStatus() async {
    setState(() {
      _isChecking = true;
    });
    try {
      final client = Supabase.instance.client;
      final response = await client.auth.getUser();
      final user = response.user;

      if (user == null) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Please sign in again.')),
        );
        Navigator.of(context).pop();
        return;
      }

      _email = user.email;

      final isVerified = user.emailConfirmedAt != null;

      if (isVerified) {
        // Try to mark the user as verified in the `users` table as well.
        try {
          await client
              .from('users')
              .update({'is_email_verified': true})
              .eq('id', user.id);
        } catch (_) {
          // Ignore DB errors here; verification still succeeded.
        }

        // Refresh auth controller state.
        await ref
            .read(authControllerProvider.notifier)
            .refreshUser();
      }

      if (!mounted) return;

      setState(() {
        _isVerified = isVerified;
        _isChecking = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _isChecking = false;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content:
              Text('Failed to check verification status. Please try again.'),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Verify email'),
      ),
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: _isChecking
              ? Column(
                  mainAxisSize: MainAxisSize.min,
                  children: const [
                    CircularProgressIndicator(),
                    SizedBox(height: 12),
                    Text('Checking verification status...'),
                  ],
                )
              : _isVerified
                  ? Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.check_circle,
                            color: Colors.green, size: 48),
                        const SizedBox(height: 12),
                        const Text(
                          'Your email has been verified!',
                          textAlign: TextAlign.center,
                        ),
                        const SizedBox(height: 16),
                        FilledButton(
                          onPressed: () {
                            Navigator.of(context).pop();
                          },
                          child: const Text('Continue'),
                        ),
                      ],
                    )
                  : Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.email_outlined,
                            color: Colors.blue, size: 48),
                        const SizedBox(height: 12),
                        Text(
                          _email != null
                              ? 'We have sent a verification email to $_email.\nPlease check your inbox and click the link.'
                              : 'We have sent a verification email.\nPlease check your inbox and click the link.',
                          textAlign: TextAlign.center,
                        ),
                        const SizedBox(height: 16),
                        FilledButton(
                          onPressed: _checkStatus,
                          child: const Text('I have verified my email'),
                        ),
                      ],
                    ),
        ),
      ),
    );
  }
}

