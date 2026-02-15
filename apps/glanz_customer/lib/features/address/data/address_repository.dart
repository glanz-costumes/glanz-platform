import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../models/address_model.dart';

final addressRepositoryProvider = Provider<AddressRepository>((ref) {
  return AddressRepository(Supabase.instance.client);
});

/// Provider that fetches all addresses for the current user.
final addressListProvider = FutureProvider.autoDispose<List<Address>>((ref) {
  return ref.read(addressRepositoryProvider).getAddresses();
});

class AddressRepository {
  final SupabaseClient _client;

  AddressRepository(this._client);

  String? get _userId => _client.auth.currentUser?.id;

  Future<List<Address>> getAddresses() async {
    if (_userId == null) return [];

    final response = await _client
        .from('addresses')
        .select()
        .eq('user_id', _userId!)
        .eq('is_active', true)
        .order('is_default', ascending: false)
        .order('created_at', ascending: false);

    return (response as List)
        .map((e) => Address.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<Address?> getDefaultAddress() async {
    if (_userId == null) return null;

    try {
      final response = await _client
          .from('addresses')
          .select()
          .eq('user_id', _userId!)
          .eq('is_default', true)
          .eq('is_active', true)
          .single();

      return Address.fromJson(response);
    } catch (_) {
      return null;
    }
  }

  Future<Address> addAddress({
    required String fullName,
    required String phone,
    required String addressLine1,
    String? addressLine2,
    String? landmark,
    required String city,
    required String state,
    required String pincode,
    String type = 'home',
    bool isDefault = false,
  }) async {
    if (_userId == null) throw Exception('Not authenticated');

    // If marking as default, unset other defaults first
    if (isDefault) {
      await _client
          .from('addresses')
          .update({'is_default': false})
          .eq('user_id', _userId!);
    }

    final response = await _client
        .from('addresses')
        .insert({
          'user_id': _userId!,
          'type': type,
          'full_name': fullName,
          'phone': phone,
          'address_line1': addressLine1,
          'address_line2': addressLine2,
          'landmark': landmark,
          'city': city,
          'state': state,
          'pincode': pincode,
          'country': 'India',
          'is_default': isDefault,
        })
        .select()
        .single();

    return Address.fromJson(response);
  }

  Future<Address> updateAddress({
    required String addressId,
    required String fullName,
    required String phone,
    required String addressLine1,
    String? addressLine2,
    String? landmark,
    required String city,
    required String state,
    required String pincode,
    String type = 'home',
    bool isDefault = false,
  }) async {
    if (_userId == null) throw Exception('Not authenticated');

    // If marking as default, unset other defaults first
    if (isDefault) {
      await _client
          .from('addresses')
          .update({'is_default': false})
          .eq('user_id', _userId!);
    }

    final response = await _client
        .from('addresses')
        .update({
          'type': type,
          'full_name': fullName,
          'phone': phone,
          'address_line1': addressLine1,
          'address_line2': addressLine2,
          'landmark': landmark,
          'city': city,
          'state': state,
          'pincode': pincode,
          'is_default': isDefault,
        })
        .eq('id', addressId)
        .select()
        .single();

    return Address.fromJson(response);
  }

  Future<void> deleteAddress(String addressId) async {
    // Soft-delete by marking inactive
    await _client
        .from('addresses')
        .update({'is_active': false})
        .eq('id', addressId);
  }

  Future<void> setDefault(String addressId) async {
    if (_userId == null) return;

    // Unset all defaults
    await _client
        .from('addresses')
        .update({'is_default': false})
        .eq('user_id', _userId!);

    // Set new default
    await _client
        .from('addresses')
        .update({'is_default': true})
        .eq('id', addressId);
  }
}
