import 'dart:io';

import 'package:flutter/services.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

/// Lightweight wrapper around [FlutterLocalNotificationsPlugin] used to
/// show download-complete style notifications (like Flipkart / Amazon).
/// Tapping the notification opens the downloaded file via platform channel.
class NotificationService {
  NotificationService._();

  static const _channel = MethodChannel('com.example.glanz_vendor/open_file');
  static final _plugin = FlutterLocalNotificationsPlugin();
  static bool _initialized = false;

  /// Must be called once before showing notifications (e.g. in main).
  static Future<void> init() async {
    if (_initialized) return;

    const androidSettings =
        AndroidInitializationSettings('@mipmap/ic_launcher');

    const iosSettings = DarwinInitializationSettings(
      requestAlertPermission: true,
      requestBadgePermission: false,
      requestSoundPermission: false,
    );

    const settings = InitializationSettings(
      android: androidSettings,
      iOS: iosSettings,
    );

    await _plugin.initialize(
      settings,
      onDidReceiveNotificationResponse: _onNotificationTapped,
    );

    // Request notification permission on Android 13+
    if (Platform.isAndroid) {
      await _plugin
          .resolvePlatformSpecificImplementation<
              AndroidFlutterLocalNotificationsPlugin>()
          ?.requestNotificationsPermission();
    }

    _initialized = true;

    // Handle app launch from notification tap (app was terminated)
    final launchDetails = await _plugin.getNotificationAppLaunchDetails();
    if (launchDetails?.didNotificationLaunchApp == true &&
        launchDetails?.notificationResponse?.payload != null &&
        launchDetails!.notificationResponse!.payload!.isNotEmpty) {
      _openFile(launchDetails.notificationResponse!.payload!);
    }
  }

  static void _onNotificationTapped(NotificationResponse response) {
    final path = response.payload;
    if (path != null && path.isNotEmpty) {
      _openFile(path);
    }
  }

  static void _openFile(String filePath) {
    if (!Platform.isAndroid) return;
    _channel.invokeMethod('openFile', {'path': filePath}).catchError((_) => false);
  }

  /// Show a "download complete" notification. Tapping it opens the file.
  static Future<void> showDownloadComplete({
    required String title,
    required String body,
    String? filePath,
  }) async {
    if (!_initialized) await init();

    const androidDetails = AndroidNotificationDetails(
      'invoice_download', // channel id
      'Invoice Downloads', // channel name
      channelDescription: 'Notifications for downloaded invoices',
      importance: Importance.high,
      priority: Priority.high,
      icon: '@mipmap/ic_launcher',
      ticker: 'Invoice downloaded',
    );

    const iosDetails = DarwinNotificationDetails();

    const details = NotificationDetails(
      android: androidDetails,
      iOS: iosDetails,
    );

    final id = DateTime.now().millisecondsSinceEpoch ~/ 1000;
    await _plugin.show(
      id,
      title,
      body,
      details,
      payload: (filePath != null && filePath.isNotEmpty) ? filePath : null,
    );
  }
}
