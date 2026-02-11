import 'package:supabase_flutter/supabase_flutter.dart';

import '../../auth/models/vendor_user.dart';
import '../models/vendor_profile.dart';

/// Repository for vendor "My Store" profile using Supabase directly.
///
/// Mirrors the logic in `StoreService` on the web.
class StoreRepository {
  StoreRepository(this._client);

  final SupabaseClient _client;

  Future<VendorProfile?> fetchVendorProfile() async {
    final userResponse = await _client.auth.getUser();
    final authUser = userResponse.user;

    if (authUser == null) {
      throw Exception('Not authenticated');
    }

    // 1. Try owner record
    final ownerRes = await _client
        .from('vendors')
        .select('*')
        .eq('user_id', authUser.id)
        .maybeSingle();

    if (ownerRes != null) {
      return VendorProfile.fromJson(ownerRes);
    }

    // 2. Try membership
    final membership = await _client
        .from('vendor_members')
        .select('vendor_id')
        .eq('user_id', authUser.id)
        .maybeSingle();

    if (membership != null && membership['vendor_id'] != null) {
      final vendorRes = await _client
          .from('vendors')
          .select('*')
          .eq('id', membership['vendor_id'])
          .maybeSingle();
      if (vendorRes != null) {
        return VendorProfile.fromJson(vendorRes);
      }
    }

    return null;
  }

  Future<VendorProfile> updateVendorProfile(
    VendorProfile? current,
    Map<String, dynamic> updates,
  ) async {
    final userResponse = await _client.auth.getUser();
    final authUser = userResponse.user;

    if (authUser == null) {
      throw Exception('Not authenticated');
    }

    // Normalize empty strings to null
    final payload = <String, dynamic>{};
    updates.forEach((key, value) {
      if (value != null) {
        payload[key] = value == '' ? null : value;
      }
    });

    if (current != null) {
      final res = await _client
          .from('vendors')
          .update(payload)
          .eq('id', current.id)
          .select()
          .maybeSingle();

      if (res == null) {
        throw Exception('Update failed');
      }
      return VendorProfile.fromJson(res);
    }

    if (!payload.containsKey('store_name') ||
        (payload['store_name'] as String).isEmpty) {
      throw Exception('Store name is required');
    }

    final newVendorData = {
      ...payload,
      'user_id': authUser.id,
      'status': 'pending',
    };

    final insertRes = await _client
        .from('vendors')
        .insert(newVendorData)
        .select()
        .maybeSingle();

    if (insertRes == null) {
      throw Exception('Creation failed');
    }

    // Best-effort: set user role to vendor
    await _client.from('users').update({'role': 'vendor'}).eq('id', authUser.id);

    return VendorProfile.fromJson(insertRes);
  }
}

