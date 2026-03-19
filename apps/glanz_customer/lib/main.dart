import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:hive_flutter/hive_flutter.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'app.dart';
import 'core/config/app_config.dart';

/// Entry point for the Glanz Customer Flutter app.
///
/// Initializes Supabase, Hive, and sqflite FFI for desktop support.
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Initialize sqflite for Windows/Linux desktop support
  if (!kIsWeb && (Platform.isWindows || Platform.isLinux)) {
    sqfliteFfiInit();
    databaseFactory = databaseFactoryFfi;
  }

  // Initialize Hive for a "good local db" experience as requested
  await Hive.initFlutter();
  await Hive.openBox('home_cache');
  await Hive.openBox('category_cache');
  await Hive.openBox('cart_cache'); // Proactive for cart too

  // Initialize Supabase (shared backend with web-customer)
  await Supabase.initialize(
    url: AppConfig.supabaseUrl,
    anonKey: AppConfig.supabaseAnonKey,
  );

  runApp(const ProviderScope(child: GlanzCustomerApp()));
}
