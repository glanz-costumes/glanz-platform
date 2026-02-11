import 'package:supabase_flutter/supabase_flutter.dart';

import '../models/product_models.dart';

/// Repository for vendor products – queries Supabase directly.
///
/// Mirrors the logic in web-vendor `app/api/products/route.ts` GET handler.
/// RLS policy "Vendors can view own products" ensures only this vendor's
/// products are returned.
class ProductsRepository {
  ProductsRepository(this._client, this._vendorId);

  final SupabaseClient _client;
  final String _vendorId;

  Future<ProductListResponse> fetchProducts({
    String? search,
    bool? isActive,
    int page = 1,
    int limit = 20,
  }) async {
    // Count
    final total = await _countProducts(search: search, isActive: isActive);
    final totalPages = total > 0 ? (total / limit).ceil() : 1;

    // Build filter query first – all filters before transforms
    var query = _client
        .from('products')
        .select('''
          id, name, slug, primary_image_url, base_price, compare_at_price,
          is_active, total_stock, track_inventory, low_stock_threshold,
          created_at, updated_at, category_id,
          category:categories(id, name, slug),
          variants:product_variants(id, stock_quantity, is_available, price, is_deleted)
        ''')
        .eq('vendor_id', _vendorId)
        .eq('is_deleted', false);

    if (search != null && search.isNotEmpty) {
      query = query.or('name.ilike.%$search%,description.ilike.%$search%');
    }
    if (isActive != null) {
      query = query.eq('is_active', isActive);
    }

    // Transforms last
    final from = (page - 1) * limit;
    final to = from + limit - 1;
    final response = await query
        .order('created_at', ascending: false)
        .range(from, to);

    final rows = (response as List<dynamic>?) ?? [];

    // Filter out soft-deleted variants (same as web API)
    final products = rows.whereType<Map<String, dynamic>>().map((row) {
      final variants = (row['variants'] as List<dynamic>?)
              ?.whereType<Map<String, dynamic>>()
              .where((v) => v['is_deleted'] != true)
              .toList() ??
          [];
      return ProductSummary.fromJson({...row, 'variants': variants});
    }).toList();

    return ProductListResponse(
      products: products,
      total: total,
      page: page,
      limit: limit,
      totalPages: totalPages,
    );
  }

  Future<int> _countProducts({String? search, bool? isActive}) async {
    var query = _client
        .from('products')
        .select('id')
        .eq('vendor_id', _vendorId)
        .eq('is_deleted', false);

    if (search != null && search.isNotEmpty) {
      query = query.or('name.ilike.%$search%,description.ilike.%$search%');
    }
    if (isActive != null) {
      query = query.eq('is_active', isActive);
    }

    final res = await query;
    return (res as List<dynamic>?)?.length ?? 0;
  }
}
