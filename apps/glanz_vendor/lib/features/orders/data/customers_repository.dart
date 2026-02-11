import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../core/api/vendor_api_client.dart';
import '../models/customer_models.dart';

/// Repository for customers – used in create order flow.
///
/// Strategy (in priority order):
/// 1. Supabase RPC `get_customers_for_vendor` – SECURITY DEFINER, returns all
///    customers regardless of RLS.  Requires the migration to be applied.
/// 2. Direct Supabase query on `users` table – returns only customers visible
///    through RLS (those who already have orders with this vendor).
/// 3. Vendor web API `/api/customers` – last resort, needs the web-vendor app
///    to be deployed and reachable.
class CustomersRepository {
  CustomersRepository(this._api, this._vendorId);

  final VendorApiClient _api;
  final String _vendorId;

  SupabaseClient get _supabase => Supabase.instance.client;

  // -----------------------------------------------------------------------
  // FETCH
  // -----------------------------------------------------------------------

  /// Fetch customers for search/select.
  /// Never throws – returns an empty list on total failure.
  Future<List<Customer>> fetchCustomers() async {
    // ---- Attempt 1: Supabase RPC (requires migration) --------------------
    try {
      final res = await _supabase.rpc(
        'get_customers_for_vendor',
        params: {'p_vendor_id': _vendorId},
      );
      final rows = (res as List<dynamic>?) ?? [];
      debugPrint('[Customers] RPC returned ${rows.length} customers');
      return rows
          .whereType<Map<String, dynamic>>()
          .map(Customer.fromJson)
          .toList();
    } catch (e) {
      debugPrint('[Customers] RPC failed (migration may not be applied): $e');
    }

    // ---- Attempt 2: Direct Supabase query (RLS applies) ------------------
    try {
      final res = await _supabase
          .from('users')
          .select('id, email, phone, full_name')
          .eq('role', 'customer')
          .order('created_at', ascending: false)
          .limit(500);

      final rows = (res as List<dynamic>?) ?? [];
      debugPrint('[Customers] Direct query returned ${rows.length} customers');
      // Return whatever RLS allows us to see (may be a subset).
      return rows
          .whereType<Map<String, dynamic>>()
          .map(Customer.fromJson)
          .toList();
    } catch (e) {
      debugPrint('[Customers] Direct Supabase query failed: $e');
    }

    // ---- Attempt 3: Vendor web API (requires deployed web-vendor) --------
    try {
      debugPrint('[Customers] Trying web API fallback');
      final res = await _api.get('/api/customers');
      final list = res['customers'] as List<dynamic>? ?? [];
      final customers = list
          .whereType<Map<String, dynamic>>()
          .map(Customer.fromJson)
          .toList();
      debugPrint('[Customers] Web API returned ${customers.length} customers');
      return customers;
    } catch (e) {
      debugPrint('[Customers] Web API failed: $e');
    }

    // All approaches failed – return empty list so UI doesn't crash.
    debugPrint('[Customers] All fetch methods failed. Returning empty list.');
    return [];
  }

  // -----------------------------------------------------------------------
  // FETCH ADDRESSES for a single customer
  // -----------------------------------------------------------------------

  /// Fetch addresses for a customer. Used when selected customer has no
  /// addresses in-memory (e.g. loaded via RPC or direct query).
  /// Returns empty list on failure.
  Future<List<CustomerAddress>> fetchAddresses(String customerId) async {
    // Try RPC first (requires migration 20260212000003)
    try {
      final res = await _supabase.rpc(
        'get_customer_addresses_for_vendor',
        params: {'p_vendor_id': _vendorId, 'p_customer_id': customerId},
      );
      final rows = (res as List<dynamic>?) ?? [];
      debugPrint('[Customers] fetchAddresses RPC returned ${rows.length}');
      return rows
          .whereType<Map<String, dynamic>>()
          .map(CustomerAddress.fromJson)
          .toList();
    } catch (e) {
      debugPrint('[Customers] fetchAddresses RPC failed: $e');
    }

    // Fallback: web API
    try {
      final res = await _api.get('/api/customers');
      final list = res['customers'] as List<dynamic>? ?? [];
      for (final raw in list) {
        if (raw is Map<String, dynamic> && raw['id'] == customerId) {
          final addrRaw = raw['addresses'];
          if (addrRaw is List) {
            return addrRaw
                .whereType<Map<String, dynamic>>()
                .map(CustomerAddress.fromJson)
                .toList();
          }
        }
      }
    } catch (_) {}
    return [];
  }

  // -----------------------------------------------------------------------
  // ADD CUSTOMER
  // -----------------------------------------------------------------------

  /// Add new customer. Returns customer (existing or newly created).
  /// Tries RPC first, then falls back to web API.
  Future<({Customer customer, bool existing})> addCustomer({
    required String email,
    required String phone,
    String? name,
  }) async {
    // ---- Try RPC --------------------------------------------------------
    try {
      final res = await _supabase.rpc('add_customer_for_vendor', params: {
        'p_vendor_id': _vendorId,
        'p_email': email.trim().toLowerCase(),
        'p_phone': phone.trim(),
        'p_name': name?.trim(),
      });
      if (res is Map<String, dynamic>) {
        final customer = Customer.fromJson(res);
        final existing = res['existing'] as bool? ?? false;
        return (customer: customer, existing: existing);
      }
    } catch (e) {
      debugPrint('[Customers] addCustomer RPC failed: $e');
    }

    // ---- Fallback: web API -----------------------------------------------
    final res = await _api.post('/api/customers', {
      'email': email.trim().toLowerCase(),
      'phone': phone.trim(),
      'name': name?.trim(),
    });
    final customer =
        Customer.fromJson(res['customer'] as Map<String, dynamic>);
    final existing = res['existing'] as bool? ?? false;
    return (customer: customer, existing: existing);
  }
}
