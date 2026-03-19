import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../features/auth/views/sign_in_screen.dart';

/// Returns `true` if the user is logged in.
/// If not, shows a toast with [message] and optionally navigates to sign-in.
bool requireAuth(
  BuildContext context,
  WidgetRef ref, {
  String message = 'Please login to continue',
  bool navigate = true,
}) {
  final user = Supabase.instance.client.auth.currentUser;
  if (user != null) return true;

  ScaffoldMessenger.of(context).showSnackBar(
    SnackBar(
      content: Text(message),
      behavior: SnackBarBehavior.floating,
      duration: const Duration(seconds: 2),
    ),
  );
  if (navigate) {
    context.push(SignInScreen.routeName);
  }
  return false;
}
