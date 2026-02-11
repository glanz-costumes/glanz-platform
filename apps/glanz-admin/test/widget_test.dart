import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glanz_admin/core/services/cache_service.dart';
import 'package:glanz_admin/main.dart';

void main() {
  testWidgets('App builds without crashing', (WidgetTester tester) async {
    final cacheService = CacheService();
    await tester.pumpWidget(MyApp(cacheService: cacheService));
    await tester.pump(); // first frame
    await tester.pump(const Duration(milliseconds: 100)); // allow post-frame callback
    // App should be showing splash or login
    expect(find.byType(MaterialApp), findsOneWidget);
  });
}
