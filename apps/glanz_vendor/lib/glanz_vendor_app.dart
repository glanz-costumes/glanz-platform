import 'package:flutter/material.dart';

import 'core/config/app_config.dart';
import 'features/auth/views/auth_gate.dart';

/// Root widget for Glanz Vendor app.
///
/// For now this wires up basic theming and
/// points to the login screen. Routing and
/// protected dashboard navigation will be
/// added as we port more of the web-vendor app.
class GlanzVendorApp extends StatelessWidget {
  const GlanzVendorApp({super.key});

  @override
  Widget build(BuildContext context) {
    final baseTheme = ThemeData(
      useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(
        seedColor: const Color(0xFF2563EB), // --admin-secondary
        primary: const Color(0xFF2563EB),
        secondary: const Color(0xFF2563EB),
        background: const Color(0xFFF6F6F7), // --admin-bg
        surface: Colors.white, // --admin-bg-card
      ),
      scaffoldBackgroundColor: const Color(0xFFF6F6F7),
      fontFamily: 'Roboto',
    );

    return MaterialApp(
      title: AppConfig.appName,
      debugShowCheckedModeBanner: false,
      theme: baseTheme.copyWith(
        appBarTheme: const AppBarTheme(
          backgroundColor: Colors.white,
          elevation: 0,
          foregroundColor: Color(0xFF202223), // --admin-text
        ),
        // Match web pf-input: border #E1E3E5, radius 8, focus #2563EB
        inputDecorationTheme: InputDecorationTheme(
          filled: true,
          fillColor: Colors.white,
          contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(8),
            borderSide: const BorderSide(color: Color(0xFFE1E3E5)),
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(8),
            borderSide: const BorderSide(color: Color(0xFFE1E3E5)),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(8),
            borderSide: const BorderSide(color: Color(0xFF2563EB), width: 2),
          ),
          errorBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(8),
            borderSide: const BorderSide(color: Color(0xFFEF4444)),
          ),
          focusedErrorBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(8),
            borderSide: const BorderSide(color: Color(0xFFEF4444), width: 2),
          ),
          hintStyle: const TextStyle(color: Color(0xFF8C9196), fontSize: 14),
          labelStyle: const TextStyle(color: Color(0xFF202223), fontSize: 14),
        ),
        bottomNavigationBarTheme: const BottomNavigationBarThemeData(
          backgroundColor: Color(0xFF1A1F5C), // web sidebar navy
          selectedItemColor: Color(0xFF2563EB), // website blue for selected item
          unselectedItemColor: Color(0xCCFFFFFF),
          elevation: 0,
        ),
      ),
      home: const AuthGate(),
    );
  }
}

