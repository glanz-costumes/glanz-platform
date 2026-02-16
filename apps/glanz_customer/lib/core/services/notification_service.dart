import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

/// Push Notification Service (FCM-ready scaffold).
///
/// ## Setup required before enabling:
///
/// 1. **Create Firebase project** at https://console.firebase.google.com
/// 2. **Add apps** (Android + iOS) to the Firebase project
/// 3. **Download config files:**
///    - Android: `google-services.json` → `android/app/`
///    - iOS: `GoogleService-Info.plist` → `ios/Runner/`
/// 4. **Add dependencies to pubspec.yaml:**
///    ```yaml
///    firebase_core: ^3.13.0
///    firebase_messaging: ^15.2.6
///    flutter_local_notifications: ^19.2.1
///    ```
/// 5. **Add to `android/build.gradle`:**
///    ```groovy
///    classpath 'com.google.gms:google-services:4.4.2'
///    ```
/// 6. **Add to `android/app/build.gradle`:**
///    ```groovy
///    apply plugin: 'com.google.gms.google-services'
///    ```
/// 7. **Uncomment the implementation in this file** and call
///    `NotificationService.instance.init()` from `main.dart`
///
/// ## Supabase token storage:
///
/// The FCM token is stored in the `user_push_tokens` table:
/// ```sql
/// CREATE TABLE IF NOT EXISTS user_push_tokens (
///   id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
///   user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
///   fcm_token text NOT NULL,
///   platform text NOT NULL, -- 'android', 'ios', 'web'
///   created_at timestamptz DEFAULT now(),
///   updated_at timestamptz DEFAULT now(),
///   UNIQUE(user_id, fcm_token)
/// );
/// ```
class NotificationService {
  NotificationService._();

  static final NotificationService instance = NotificationService._();

  final _client = Supabase.instance.client;

  bool _initialized = false;

  /// Initialize push notifications.
  /// Call this after Firebase.initializeApp() and after user is authenticated.
  Future<void> init() async {
    if (_initialized) return;
    _initialized = true;

    // TODO: Uncomment after adding Firebase dependencies
    //
    // await Firebase.initializeApp();
    //
    // final messaging = FirebaseMessaging.instance;
    //
    // // Request permission (iOS + Android 13+)
    // final settings = await messaging.requestPermission(
    //   alert: true,
    //   badge: true,
    //   sound: true,
    //   provisional: false,
    // );
    //
    // if (settings.authorizationStatus == AuthorizationStatus.denied) {
    //   debugPrint('[Notifications] Permission denied');
    //   return;
    // }
    //
    // // Get FCM token
    // final token = await messaging.getToken();
    // if (token != null) {
    //   await _saveToken(token);
    // }
    //
    // // Listen for token refreshes
    // messaging.onTokenRefresh.listen(_saveToken);
    //
    // // Handle foreground messages
    // FirebaseMessaging.onMessage.listen(_handleForegroundMessage);
    //
    // // Handle background message taps
    // FirebaseMessaging.onMessageOpenedApp.listen(_handleMessageTap);
    //
    // // Handle terminated-state message tap
    // final initialMessage = await messaging.getInitialMessage();
    // if (initialMessage != null) {
    //   _handleMessageTap(initialMessage);
    // }

    debugPrint('[Notifications] Service initialized (FCM not yet configured)');
  }

  /// Store FCM token in Supabase for backend push delivery.
  // ignore: unused_element
  Future<void> _saveToken(String token) async {
    final userId = _client.auth.currentUser?.id;
    if (userId == null) return;

    try {
      final platform = defaultTargetPlatform == TargetPlatform.iOS
          ? 'ios'
          : 'android';

      await _client.from('user_push_tokens').upsert({
        'user_id': userId,
        'fcm_token': token,
        'platform': platform,
        'updated_at': DateTime.now().toIso8601String(),
      }, onConflict: 'user_id,fcm_token');

      debugPrint('[Notifications] Token saved for $platform');
    } catch (e) {
      debugPrint('[Notifications] Failed to save token: $e');
    }
  }

  /// Remove token on logout.
  Future<void> removeToken(String token) async {
    try {
      await _client.from('user_push_tokens').delete().eq('fcm_token', token);
    } catch (e) {
      debugPrint('[Notifications] Failed to remove token: $e');
    }
  }

  // void _handleForegroundMessage(RemoteMessage message) {
  //   debugPrint('[Notifications] Foreground: ${message.notification?.title}');
  //   // Show local notification using flutter_local_notifications
  // }
  //
  // void _handleMessageTap(RemoteMessage message) {
  //   debugPrint('[Notifications] Tapped: ${message.data}');
  //   // Navigate based on message data:
  //   //   { "type": "order_update", "order_id": "..." } → /order-detail/<id>
  //   //   { "type": "promotion", "product_slug": "..." } → /product/<slug>
  // }
}
