import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/vendor_model.dart';
import '../../../../core/services/cache_service.dart';

class VendorRepository {
  final SupabaseClient _supabase;
  final CacheService _cache;

  VendorRepository(this._supabase, this._cache);

  Future<Map<String, dynamic>> fetchVendors({
    int page = 1,
    int limit = 20,
    String search = '',
    String status = 'all',
  }) async {
    // Return cached data if page 1 and no search/filter (simple offline first)
    if (page == 1 && search.isEmpty && status == 'all') {
      final cached = _cache.getVendors();
      if (cached.isNotEmpty) {
        // We still fetch from remote in background or after returning
        // but for now let's just use it to show something
      }
    }

    try {
      var query = _supabase.from('vendors').select('*');

      if (status != 'all') {
        query = query.eq('status', status);
      }

      if (search.isNotEmpty) {
        query = query.or('store_name.ilike.%$search%,business_name.ilike.%$search%,email.ilike.%$search%');
      }

      final from = (page - 1) * limit;
      final to = from + limit - 1;

      final response = await query
          .order('created_at', ascending: false)
          .range(from, to)
          .count(CountOption.exact);

      final List<dynamic> data = response.data;
      final int total = response.count;

      final vendors = data.map((e) => Vendor.fromJson(e)).toList();

      // Save to cache if first page
      if (page == 1 && search.isEmpty && status == 'all') {
        await _cache.saveVendors(vendors);
      }

      return {
        'vendors': vendors,
        'total': total,
      };
    } catch (e) {
      // If error (offline), fallback to cache
      if (page == 1 && search.isEmpty && status == 'all') {
        final cached = _cache.getVendors();
        if (cached.isNotEmpty) {
           return {
             'vendors': cached,
             'total': cached.length,
           };
        }
      }
      throw Exception('Failed to fetch vendors: $e');
    }
  }

  Future<Vendor> fetchVendorDetails(String id) async {
    try {
      final response = await _supabase
          .from('vendors')
          .select('*')
          .eq('id', id)
          .single();

      final vendor = Vendor.fromJson(response);
      await _cache.saveVendor(vendor);
      return vendor;
    } catch (e) {
      // Offline fallback
      final cached = _cache.getVendors().firstWhere((v) => v.id == id);
      return cached;
    }
  }

  Future<void> updateVendorStatus(String id, String status, String adminId) async {
    try {
      final updateData = {
        'status': status,
        'updated_at': DateTime.now().toIso8601String(),
      };

      if (status == 'active') {
        updateData['approved_at'] = DateTime.now().toIso8601String();
        updateData['approved_by'] = adminId;
      }

      await _supabase.from('vendors').update(updateData).eq('id', id);
    } catch (e) {
      throw Exception('Failed to update vendor status: $e');
    }
  }

  Future<void> updateVendor(String id, Map<String, dynamic> data) async {
    try {
      await _supabase.from('vendors').update(data).eq('id', id);
    } catch (e) {
      throw Exception('Failed to update vendor: $e');
    }
  }

  Future<void> deleteVendor(String id, String userId) async {
    try {
      // 1. Delete vendor record
      await _supabase.from('vendors').delete().eq('id', id);
      
      // 2. Delete user record
      await _supabase.from('users').delete().eq('id', userId);
      
      // 3. Delete auth user (Note: This requires admin client or edge function)
      // Since we are an app, we might need an RPC or edge function for this.
      // For now, we'll assume the DB delete is enough or handled by triggers.
    } catch (e) {
      throw Exception('Failed to delete vendor: $e');
    }
  }
}
