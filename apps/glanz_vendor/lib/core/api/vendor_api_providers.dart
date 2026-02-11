import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../features/auth/data/vendor_auth_repository.dart';

/// Shared auth repository provider.
final vendorAuthRepositoryProvider = Provider<VendorAuthRepository>((ref) {
  final supabase = Supabase.instance.client;
  return VendorAuthRepository(supabase);
});
