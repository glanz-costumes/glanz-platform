package com.llfbandit.app_links;

import androidx.annotation.NonNull;

import io.flutter.embedding.engine.plugins.FlutterPlugin;

/**
 * Minimal no-op stub for AppLinksPlugin.
 *
 * This exists only so that the generated plugin registrant can compile
 * when it tries to reference com.llfbandit.app_links.AppLinksPlugin
 * for this app. The actual deep link handling is implemented in the
 * dedicated mobile apps, not in glanz_vendor.
 */
public class AppLinksPlugin implements FlutterPlugin {
  @Override
  public void onAttachedToEngine(@NonNull FlutterPluginBinding binding) {
    // No-op
  }

  @Override
  public void onDetachedFromEngine(@NonNull FlutterPluginBinding binding) {
    // No-op
  }
}

