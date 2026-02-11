import 'dart:io';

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

  /// Fetch categories for filters (global, not vendor-specific).
  Future<List<CategorySummary>> fetchCategories() async {
    final res = await _client
        .from('categories')
        .select('id, name, slug')
        .eq('is_active', true)
        .order('name');

    final rows = (res as List<dynamic>?) ?? [];
    return rows
        .whereType<Map<String, dynamic>>()
        .map((r) => CategorySummary(
              id: r['id'] as String,
              name: r['name'] as String? ?? '',
              slug: r['slug'] as String?,
            ))
        .toList();
  }

  Future<ProductListResponse> fetchProducts({
    String? search,
    bool? isActive,
    String? categoryId,
    int page = 1,
    int limit = 20,
  }) async {
    // Count
    final total = await _countProducts(search: search, isActive: isActive, categoryId: categoryId);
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
    if (categoryId != null && categoryId.isNotEmpty) {
      query = query.eq('category_id', categoryId);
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

  Future<int> _countProducts({
    String? search,
    bool? isActive,
    String? categoryId,
  }) async {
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
    if (categoryId != null && categoryId.isNotEmpty) {
      query = query.eq('category_id', categoryId);
    }

    final res = await query;
    return (res as List<dynamic>?)?.length ?? 0;
  }

  /// Fetch single product with full details (for edit screen).
  Future<ProductDetail?> fetchProduct(String productId) async {
    final res = await _client
        .from('products')
        .select('''
          *,
          category:categories(id, name, slug),
          variants:product_variants(*)
        ''')
        .eq('id', productId)
        .eq('vendor_id', _vendorId)
        .eq('is_deleted', false)
        .maybeSingle();

    if (res == null) return null;
    final row = Map<String, dynamic>.from(res as Map);
    final variants = (row['variants'] as List<dynamic>?)
            ?.whereType<Map<String, dynamic>>()
            .where((v) => v['is_deleted'] != true)
            .toList() ??
        [];
    return ProductDetail.fromJson({...row, 'variants': variants});
  }

  /// Update product (e.g. is_active, total_stock).
  Future<ProductSummary?> updateProduct(String productId, Map<String, dynamic> updates) async {
    final res = await _client
        .from('products')
        .update({...updates, 'updated_at': DateTime.now().toUtc().toIso8601String()})
        .eq('id', productId)
        .eq('vendor_id', _vendorId)
        .select('''
          id, name, slug, primary_image_url, base_price, compare_at_price,
          is_active, total_stock, track_inventory, low_stock_threshold,
          created_at, updated_at, category_id,
          category:categories(id, name, slug),
          variants:product_variants(id, stock_quantity, is_available, price, is_deleted)
        ''')
        .maybeSingle();

    if (res == null) return null;
    final row = Map<String, dynamic>.from(res as Map);
    final variants = (row['variants'] as List<dynamic>?)
            ?.whereType<Map<String, dynamic>>()
            .where((v) => v['is_deleted'] != true)
            .toList() ??
        [];
    return ProductSummary.fromJson({...row, 'variants': variants});
  }

  /// Soft-delete product (set is_deleted = true).
  Future<void> deleteProduct(String productId) async {
    await _client
        .from('products')
        .update({'is_deleted': true, 'updated_at': DateTime.now().toUtc().toIso8601String()})
        .eq('id', productId)
        .eq('vendor_id', _vendorId);
  }

  /// Add variant to product.
  Future<ProductVariant> addVariant(String productId, Map<String, dynamic> variant) async {
    final res = await _client
        .from('product_variants')
        .insert({
          'product_id': productId,
          'sku': variant['sku'],
          'name': variant['name'],
          'size': variant['size'],
          'color': variant['color'],
          'style': variant['style'],
          'material': variant['material'],
          'price': variant['price'],
          'compare_at_price': variant['compare_at_price'],
          'stock_quantity': variant['stock_quantity'] ?? 0,
          'is_available': variant['is_available'] ?? true,
          'image_url': variant['image_url'],
        })
        .select()
        .single();
    return ProductVariant.fromJson(res as Map<String, dynamic>);
  }

  /// Update variant.
  Future<void> updateVariant(String productId, String variantId, Map<String, dynamic> updates) async {
    await _client
        .from('product_variants')
        .update(updates)
        .eq('id', variantId)
        .eq('product_id', productId);
  }

  /// Soft-delete variant.
  Future<void> deleteVariant(String productId, String variantId) async {
    await _client
        .from('product_variants')
        .update({'is_deleted': true})
        .eq('id', variantId)
        .eq('product_id', productId);
  }

  /// Upload product image to Supabase Storage (products bucket).
  /// Returns public URL.
  Future<String> uploadProductImage(File file) async {
    final ext = file.path.split('.').last;
    final fileName =
        'products/$_vendorId/${DateTime.now().millisecondsSinceEpoch}-${DateTime.now().millisecond}.$ext';

    await _client.storage.from('products').upload(fileName, file);

    final publicUrl = _client.storage.from('products').getPublicUrl(fileName);
    return publicUrl;
  }
}
