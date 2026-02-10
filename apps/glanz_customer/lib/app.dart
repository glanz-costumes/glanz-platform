import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'core/config/app_config.dart';
import 'features/home/views/home_screen.dart';
import 'features/products/views/products_screen.dart';
import 'features/cart/views/cart_screen.dart';
import 'features/auth/views/sign_in_screen.dart';
import 'features/auth/views/sign_up_screen.dart';
import 'features/auth/views/forgot_password_screen.dart';
import 'features/auth/views/reset_password_screen.dart';
import 'features/auth/views/verify_email_screen.dart';

/// Root widget for the Glanz Customer app.
///
/// This wires up theming, routing, and top-level app configuration.
class GlanzCustomerApp extends ConsumerWidget {
  const GlanzCustomerApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return MaterialApp(
      title: AppConfig.appName,
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: Colors.deepPurple),
        useMaterial3: true,
      ),
      initialRoute: '/',
      routes: {
        '/': (_) => const HomeScreen(),
        ProductsScreen.routeName: (_) => const ProductsScreen(),
        CartScreen.routeName: (_) => const CartScreen(),
        SignInScreen.routeName: (_) => const SignInScreen(),
        SignUpScreen.routeName: (_) => const SignUpScreen(),
        ForgotPasswordScreen.routeName: (_) => const ForgotPasswordScreen(),
        ResetPasswordScreen.routeName: (_) => const ResetPasswordScreen(),
        VerifyEmailScreen.routeName: (_) => const VerifyEmailScreen(),
      },
    );
  }
}


