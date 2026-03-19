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
        .map(
          (r) => CategorySummary(
            id: r['id'] as String,
            name: r['name'] as String? ?? '',
            slug: r['slug'] as String?,
          ),
        )
        .toList();
  }

  Future<ProductListResponse> fetchProducts({
    String? search,
    bool? isActive,
    String? categoryId,
    String sortOrder = 'newest',
    String? listingMode,
    int page = 1,
    int limit = 20,
  }) async {
    // Count
    final total = await _countProducts(
      search: search,
      isActive: isActive,
      categoryId: categoryId,
    );
    final totalPages = total > 0 ? (total / limit).ceil() : 1;

    // Build filter query first – all filters before transforms
    var query = _client
        .from('products')
        .select('''
          id, name, slug, primary_image_url, image_urls, base_price, compare_at_price,
          is_active, total_stock, track_inventory, low_stock_threshold,
          listing_mode, material, style,
          created_at, updated_at, category_id,
          category:categories(id, name, slug),
          variants:product_variants(id, stock_quantity, is_available, price, is_deleted, image_url),
          colors:product_colors(id, color_name, product_color_images(image_url, sort_order))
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
    if (listingMode != null && listingMode.isNotEmpty) {
      query = query.eq('listing_mode', listingMode);
    }

    // Sort order
    final from = (page - 1) * limit;
    final to = from + limit - 1;
    late final dynamic response;
    switch (sortOrder) {
      case 'price_asc':
        response = await query
            .order('base_price', ascending: true)
            .range(from, to);
        break;
      case 'price_desc':
        response = await query
            .order('base_price', ascending: false)
            .range(from, to);
        break;
      case 'name_asc':
        response = await query.order('name', ascending: true).range(from, to);
        break;
      default: // 'newest'
        response = await query
            .order('created_at', ascending: false)
            .range(from, to);
    }

    final rows = (response as List<dynamic>?) ?? [];

    // Filter out soft-deleted variants (same as web API)
    final products = rows.whereType<Map<String, dynamic>>().map((row) {
      final variants =
          (row['variants'] as List<dynamic>?)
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
          variants:product_variants(*),
          colors:product_colors(id, color_name, product_color_images(id, image_url, sort_order)),
          sizes:product_sizes(id, size_name, sort_order)
        ''')
        .eq('id', productId)
        .eq('vendor_id', _vendorId)
        .eq('is_deleted', false)
        .maybeSingle();

    if (res == null) return null;
    final row = Map<String, dynamic>.from(res as Map);
    final variants =
        (row['variants'] as List<dynamic>?)
            ?.whereType<Map<String, dynamic>>()
            .where((v) => v['is_deleted'] != true)
            .toList() ??
        [];
    return ProductDetail.fromJson({...row, 'variants': variants});
  }

  /// Update product (e.g. is_active, total_stock).
  Future<ProductSummary?> updateProduct(
    String productId,
    Map<String, dynamic> updates,
  ) async {
    // Extract colors/sizes for separate table handling
    final colorsData = updates.remove('colors') as List<dynamic>?;
    final sizesData = updates.remove('sizes') as List<dynamic>?;

    final res = await _client
        .from('products')
        .update({
          ...updates,
          'updated_at': DateTime.now().toUtc().toIso8601String(),
        })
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

    // Upsert colors
    if (colorsData != null) {
      // Delete existing colors and their images
      final existingColors = await _client
          .from('product_colors')
          .select('id')
          .eq('product_id', productId);
      final existingColorIds =
          (existingColors as List<dynamic>?)
              ?.whereType<Map<String, dynamic>>()
              .map((c) => c['id'] as String)
              .toList() ??
          [];
      for (final cid in existingColorIds) {
        await _client.from('product_color_images').delete().eq('color_id', cid);
      }
      if (existingColorIds.isNotEmpty) {
        await _client
            .from('product_colors')
            .delete()
            .eq('product_id', productId);
      }
      // Insert new colors
      await _insertColors(productId, colorsData);
    }

    // Upsert sizes
    if (sizesData != null) {
      await _client.from('product_sizes').delete().eq('product_id', productId);
      await _insertSizes(productId, sizesData);
    }

    if (res == null) return null;
    final row = Map<String, dynamic>.from(res as Map);
    final variants =
        (row['variants'] as List<dynamic>?)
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
        .update({
          'is_deleted': true,
          'updated_at': DateTime.now().toUtc().toIso8601String(),
        })
        .eq('id', productId)
        .eq('vendor_id', _vendorId);
  }

  /// Add variant to product.
  Future<ProductVariant> addVariant(
    String productId,
    Map<String, dynamic> variant,
  ) async {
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
    return ProductVariant.fromJson(Map<String, dynamic>.from(res as Map));
  }

  /// Update variant.
  Future<void> updateVariant(
    String productId,
    String variantId,
    Map<String, dynamic> updates,
  ) async {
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

  /// Generate unique slug from product name (mirrors web domain/products/utils.ts).
  String _generateSlug(String name, List<String> existingSlugs) {
    final baseSlug = name
        .toLowerCase()
        .replaceAll(RegExp(r'[^a-z0-9]+'), '-')
        .replaceAll(RegExp(r'^-|-$'), '');
    if (!existingSlugs.contains(baseSlug)) return baseSlug;
    var counter = 1;
    var slug = '$baseSlug-$counter';
    while (existingSlugs.contains(slug)) {
      counter++;
      slug = '$baseSlug-$counter';
    }
    return slug;
  }

  /// Calculate total stock from variants.
  int _calculateTotalStock(List<Map<String, dynamic>>? variants) {
    if (variants == null || variants.isEmpty) return 0;
    return variants.fold<int>(
      0,
      (sum, v) => sum + ((v['stock_quantity'] as num?)?.toInt() ?? 0),
    );
  }

  /// Create new product (mirrors web API POST /api/products).
  Future<ProductSummary> createProduct(Map<String, dynamic> data) async {
    final name = (data['name'] as String?)?.trim() ?? '';
    if (name.isEmpty) throw Exception('Product name is required');

    final basePrice = (data['base_price'] as num?)?.toDouble();
    if (basePrice == null || basePrice < 0) {
      throw Exception('Valid base price is required');
    }

    final existingSlugs = await _client
        .from('products')
        .select('slug')
        .eq('vendor_id', _vendorId)
        .like(
          'slug',
          '${name.toLowerCase().replaceAll(RegExp(r'[^a-z0-9]+'), '-')}%',
        );
    final slugs =
        (existingSlugs as List<dynamic>?)
            ?.whereType<Map<String, dynamic>>()
            .map((r) => r['slug'] as String? ?? '')
            .where((s) => s.isNotEmpty)
            .toList() ??
        [];
    final slug = _generateSlug(name, slugs);

    final variants = data['variants'] as List<dynamic>?;
    final variantMaps =
        variants?.whereType<Map<String, dynamic>>().toList() ?? [];
    final totalStock = _calculateTotalStock(variantMaps);

    final productData = <String, dynamic>{
      'vendor_id': _vendorId,
      'name': name,
      'slug': slug,
      'description': (data['description'] as String?)?.trim(),
      'short_description': (data['short_description'] as String?)?.trim(),
      'category_id': data['category_id'],
      'base_price': basePrice,
      'compare_at_price': data['compare_at_price'] != null
          ? (data['compare_at_price'] as num).toDouble()
          : null,
      'primary_image_url': data['primary_image_url'],
      'image_urls': data['image_urls'] ?? [],
      'size_chart_url': (data['size_chart_url'] as String?)?.trim(),
      'size_chart_table': data['size_chart_table'],
      'size_chart_columns': data['size_chart_columns'],
      'size_chart_guidelines': (data['size_chart_guidelines'] as String?)
          ?.trim(),
      'gender': data['gender'] ?? [],
      'age_group': data['age_group'] ?? [],
      'tags': data['tags'] ?? [],
      'track_inventory': data['track_inventory'] ?? true,
      'total_stock': totalStock,
      'low_stock_threshold': data['low_stock_threshold'] ?? 5,
      'is_active': data['is_active'] ?? true,
      'is_deleted': false,
      'meta_title': (data['meta_title'] as String?)?.trim(),
      'meta_description': (data['meta_description'] as String?)?.trim(),
      'listing_mode': data['listing_mode'] ?? 'single',
      'material': (data['material'] as String?)?.trim(),
      'style': (data['style'] as String?)?.trim(),
    };

    final res = await _client.from('products').insert(productData).select('''
          id, name, slug, primary_image_url, base_price, compare_at_price,
          is_active, total_stock, track_inventory, low_stock_threshold,
          created_at, updated_at, category_id,
          category:categories(id, name, slug),
          variants:product_variants(id, stock_quantity, is_available, price, is_deleted)
        ''').single();

    final productId = res['id'] as String;

    if (variantMaps.isNotEmpty) {
      final basePriceVal = basePrice;
      final variantRecords = variantMaps
          .map(
            (v) => {
              'product_id': productId,
              'sku': v['sku'],
              'name': v['name'] ?? 'Variant',
              'size': v['size'],
              'color': v['color'],
              'style': v['style'],
              'material': v['material'],
              'price': (v['price'] as num?)?.toDouble() ?? basePriceVal,
              'compare_at_price': v['compare_at_price'] != null
                  ? (v['compare_at_price'] as num).toDouble()
                  : null,
              'stock_quantity': (v['stock_quantity'] as num?)?.toInt() ?? 0,
              'is_available': v['is_available'] ?? true,
              'image_url': v['image_url'],
            },
          )
          .toList();
      await _client.from('product_variants').insert(variantRecords);
    }

    // Insert colors
    final colorsData = data['colors'] as List<dynamic>?;
    if (colorsData != null && colorsData.isNotEmpty) {
      await _insertColors(productId, colorsData);
    }

    // Insert sizes
    final sizesData = data['sizes'] as List<dynamic>?;
    if (sizesData != null && sizesData.isNotEmpty) {
      await _insertSizes(productId, sizesData);
    }

    final row = Map<String, dynamic>.from(res as Map);
    final variantsRes =
        (row['variants'] as List<dynamic>?)
            ?.whereType<Map<String, dynamic>>()
            .where((v) => v['is_deleted'] != true)
            .toList() ??
        [];
    return ProductSummary.fromJson({...row, 'variants': variantsRes});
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

  /// Insert color records with their images into product_colors and product_color_images.
  Future<void> _insertColors(String productId, List<dynamic> colorsData) async {
    for (var i = 0; i < colorsData.length; i++) {
      final c = colorsData[i] as Map<String, dynamic>;
      final colorName = (c['name'] as String?)?.trim() ?? '';
      if (colorName.isEmpty) continue;
      final colorSlug = colorName.toLowerCase().replaceAll(
        RegExp(r'[^a-z0-9]+'),
        '-',
      );
      final colorRes = await _client
          .from('product_colors')
          .insert({
            'product_id': productId,
            'color_name': colorName,
            'color_slug': colorSlug,
            'is_active': true,
          })
          .select('id')
          .single();
      final colorId = colorRes['id'] as String;
      final images = c['images'] as List<dynamic>? ?? [];
      if (images.isNotEmpty) {
        final imageRecords = images
            .asMap()
            .entries
            .map(
              (entry) => {
                'color_id': colorId,
                'image_url': entry.value.toString(),
                'sort_order': entry.key,
              },
            )
            .toList();
        await _client.from('product_color_images').insert(imageRecords);
      }
    }
  }

  /// Insert size records into product_sizes.
  Future<void> _insertSizes(String productId, List<dynamic> sizesData) async {
    final sizeRecords = <Map<String, dynamic>>[];
    for (var i = 0; i < sizesData.length; i++) {
      final s = sizesData[i] as Map<String, dynamic>;
      final sizeName = (s['name'] as String?)?.trim() ?? '';
      if (sizeName.isEmpty) continue;
      sizeRecords.add({
        'product_id': productId,
        'size_name': sizeName,
        'sort_order': i,
      });
    }
    if (sizeRecords.isNotEmpty) {
      await _client.from('product_sizes').insert(sizeRecords);
    }
  }
}
