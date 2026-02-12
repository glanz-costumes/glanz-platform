import 'package:flutter/material.dart';
import 'package:glanz_admin/core/theme/app_text_styles.dart';

/// Styled text using app text styles. Use instead of raw [Text] for consistency.
class AppText extends StatelessWidget {
  const AppText(
    this.data, {
    super.key,
    this.style,
    this.color,
    this.maxLines,
    this.overflow,
    this.textAlign,
  });

  final String data;
  final AppTextStyle? style;
  final Color? color;
  final int? maxLines;
  final TextOverflow? overflow;
  final TextAlign? textAlign;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final textStyle = _resolveStyle(theme);
    final effectiveColor = color ?? theme.colorScheme.onSurface;
    return Text(
      data,
      style: textStyle?.copyWith(color: effectiveColor) ?? theme.textTheme.bodyMedium?.copyWith(color: effectiveColor),
      maxLines: maxLines,
      overflow: overflow,
      textAlign: textAlign,
    );
  }

  TextStyle? _resolveStyle(ThemeData theme) {
    switch (style) {
      case AppTextStyle.displayLarge:
        return AppTextStyles.displayLarge;
      case AppTextStyle.displayMedium:
        return AppTextStyles.displayMedium;
      case AppTextStyle.headlineLarge:
        return AppTextStyles.headlineLarge;
      case AppTextStyle.headlineMedium:
        return AppTextStyles.headlineMedium;
      case AppTextStyle.titleLarge:
        return AppTextStyles.titleLarge;
      case AppTextStyle.titleMedium:
        return AppTextStyles.titleMedium;
      case AppTextStyle.bodyLarge:
        return AppTextStyles.bodyLarge;
      case AppTextStyle.bodyMedium:
        return AppTextStyles.bodyMedium;
      case AppTextStyle.bodySmall:
        return AppTextStyles.bodySmall;
      case AppTextStyle.labelLarge:
        return AppTextStyles.labelLarge;
      case AppTextStyle.caption:
        return AppTextStyles.caption;
      case null:
        return null;
    }
  }
}

enum AppTextStyle {
  displayLarge,
  displayMedium,
  headlineLarge,
  headlineMedium,
  titleLarge,
  titleMedium,
  bodyLarge,
  bodyMedium,
  bodySmall,
  labelLarge,
  caption,
}
