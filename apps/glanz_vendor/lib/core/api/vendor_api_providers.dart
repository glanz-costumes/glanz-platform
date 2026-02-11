import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../features/auth/data/vendor_auth_repository.dart';
import 'vendor_api_client.dart';

/// Shared auth repository for vendor API clients.
final vendorAuthRepositoryProvider = Provider<VendorAuthRepository>((ref) {
  final supabase = Supabase.instance.client;
  return VendorAuthRepository(supabase);
});

/// Shared API client for vendor web API (mirrors web-vendor lib/api/client.ts).
final vendorApiClientProvider = Provider<VendorApiClient>((ref) {
  final authRepo = ref.watch(vendorAuthRepositoryProvider);
  return VendorApiClient(authRepo);
});
