import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../core/services/dio_client.dart';
import '../models/address_model.dart';

final addressRepositoryProvider = Provider<AddressRepository>((ref) {
  final dio = ref.watch(dioClientProvider);
  return AddressRepository(dio);
});

/// Provider that fetches all addresses for the current user.
final addressListProvider = FutureProvider.autoDispose<List<Address>>((ref) {
  return ref.read(addressRepositoryProvider).getAddresses();
});

class AddressRepository {
  final Dio _dio;

  AddressRepository(this._dio);

  Future<List<Address>> getAddresses() async {
    try {
      final response = await _dio.get('/api/account/addresses');
      final List<dynamic> addressesData = response.data['addresses'] ?? [];
      return addressesData
          .whereType<Map<String, dynamic>>()
          .map<Address>((e) => Address.fromJson(e))
          .toList();
    } catch (e) {
      debugPrint(
        'Error fetching addresses via API, falling back to Supabase: $e',
      );
      try {
        final user = Supabase.instance.client.auth.currentUser;
        if (user == null) return [];

        final data = await Supabase.instance.client
            .from('addresses')
            .select()
            .eq('user_id', user.id)
            .eq('is_active', true)
            .order('is_default', ascending: false)
            .order('created_at', ascending: false);

        return (data as List)
            .whereType<Map<String, dynamic>>()
            .map<Address>((e) => Address.fromJson(e))
            .toList();
      } catch (fallbackError) {
        debugPrint('Supabase fallback error for addresses: $fallbackError');
        return [];
      }
    }
  }

  Future<Address?> getDefaultAddress() async {
    try {
      final addresses = await getAddresses();
      if (addresses.isEmpty) return null;
      return addresses.firstWhere(
        (a) => a.isDefault,
        orElse: () => addresses.first,
      );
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
    final response = await _dio.post(
      '/api/account/addresses',
      data: {
        'full_name': fullName,
        'phone': phone,
        'address_line1': addressLine1,
        'address_line2': addressLine2,
        'landmark': landmark,
        'city': city,
        'state': state,
        'pincode': pincode,
        'country': 'India',
        'type': type,
        'is_default': isDefault,
      },
    );

    return Address.fromJson(response.data['address']);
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
    final response = await _dio.put(
      '/api/account/addresses/$addressId',
      data: {
        'full_name': fullName,
        'phone': phone,
        'address_line1': addressLine1,
        'address_line2': addressLine2,
        'landmark': landmark,
        'city': city,
        'state': state,
        'pincode': pincode,
        'type': type,
        'is_default': isDefault,
      },
    );

    return Address.fromJson(response.data['address']);
  }

  Future<void> deleteAddress(String addressId) async {
    await _dio.delete('/api/account/addresses/$addressId');
  }

  Future<void> setDefault(String addressId) async {
    // The PUT endpoint handles unsetting other defaults if is_default is true
    // But we need to fetch the existing address data first or just send the partial update if the API supports it.
    // Looking at the Next.js API, it expects the full body.
    // For simplicity, we can fetch all, find ours, and update.
    final addresses = await getAddresses();
    final address = addresses.firstWhere((a) => a.id == addressId);

    await updateAddress(
      addressId: addressId,
      fullName: address.fullName,
      phone: address.phone,
      addressLine1: address.addressLine1,
      addressLine2: address.addressLine2,
      landmark: address.landmark,
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      type: address.type,
      isDefault: true,
    );
  }
}
