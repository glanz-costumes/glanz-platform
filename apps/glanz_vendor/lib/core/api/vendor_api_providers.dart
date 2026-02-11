import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../features/auth/data/vendor_auth_repository.dart';
import 'vendor_api_client.dart';

/// Shared auth repository provider.
final vendorAuthRepositoryProvider = Provider<VendorAuthRepository>((ref) {
  final supabase = Supabase.instance.client;
  return VendorAuthRepository(supabase);
});

/// Shared API client for vendor web API (members, etc.).
final vendorApiClientProvider = Provider<VendorApiClient>((ref) {
  return VendorApiClient(ref.read(vendorAuthRepositoryProvider));
});
