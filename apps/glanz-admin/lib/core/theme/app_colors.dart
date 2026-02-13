import 'package:flutter/material.dart';

/// App color palette. Use via [Theme.of(context).colorScheme] or [AppColors] for static access.
class AppColors {
  AppColors._();

  // Primary brand color (buttons, FAB, active states)
  static const Color primary = Color(0xFF2D3394);
  static const Color primaryLight = Color(0xFF5A61B8);
  static const Color primaryDark = Color(0xFF1E2370);

  // Secondary / accent (optional)
  static const Color secondary = Color(0xFF6C63FF);
  static const Color secondaryLight = Color(0xFF9D97FF);

  // Neutrals
  static const Color surface = Color(0xFFFFFFFF);
  static const Color surfaceVariant = Color(0xFFF5F5F7);
  static const Color onSurface = Color(0xFF1A1A1A);
  static const Color onSurfaceVariant = Color(0xFF5C5C6B);
  static const Color outline = Color(0xFFD1D1D6);
  static const Color outlineVariant = Color(0xFFE8E8ED);

  // Semantic
  static const Color error = Color(0xFFB00020);
  static const Color errorContainer = Color(0xFFFFDAD6);
  static const Color success = Color(0xFF2E7D32);
  static const Color warning = Color(0xFFF57C00);

  // Gradient (e.g. login background)
  static Color primaryTint(double alpha) => primary.withValues(alpha: alpha);
}
