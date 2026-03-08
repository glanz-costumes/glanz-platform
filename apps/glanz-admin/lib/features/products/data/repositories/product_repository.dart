import 'dart:io';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/product_model.dart';
import '../../../categories/data/models/category_model.dart';
import '../../../../core/services/cache_service.dart';

class ProductRepository {
  final SupabaseClient _supabase;
  final CacheService _cache;

  ProductRepository(this._supabase, this._cache);

  // --- Products ---

  Future<Map<String, dynamic>> fetchProducts({
    int page = 1,
    int limit = 20,
    String? search,
    String? categoryId,
  }) async {
    // Offline first
    if (page == 1 && (search == null || search.isEmpty) && (categoryId == null || categoryId == 'all')) {
       final cached = _cache.getProducts();
       if (cached.isNotEmpty) {
         // Show cache, but continue to fetch from remote
       }
    }

    try {
      var query = _supabase.from('products').select('''
        *,
        vendor:vendors(id, store_name, business_name, email, phone, status),
        category:categories(*),
        variants:product_variants(*)
      ''');

      query = query.eq('is_deleted', false);

      if (categoryId != null && categoryId != 'all') {
        query = query.eq('category_id', categoryId);
      }

      if (search != null && search.isNotEmpty) {
        query = query.ilike('name', '%$search%');
      }

      final from = (page - 1) * limit;
      final to = from + limit - 1;

      final response = await query
          .order('created_at', ascending: false)
          .range(from, to)
          .count(CountOption.exact);

      final List<dynamic> data = response.data;
      final int total = response.count;

      final products = data.map((e) => Product.fromJson(e)).toList();

      // Update cache
      if (page == 1 && (search == null || search.isEmpty) && (categoryId == null || categoryId == 'all')) {
        await _cache.saveProducts(products);
      }

      return {
        'products': products,
        'total': total,
      };
    } catch (e) {
      if (page == 1 && (search == null || search.isEmpty) && (categoryId == null || categoryId == 'all')) {
        final cached = _cache.getProducts();
        if (cached.isNotEmpty) {
           return {
             'products': cached,
             'total': cached.length,
           };
        }
      }
      throw Exception('Failed to fetch products: $e');
    }
  }

  Future<Product> fetchProductById(String id) async {
    try {
      final response = await _supabase.from('products').select('''
        *,
        vendor:vendors(id, store_name, business_name, email, phone, status),
        category:categories(*),
        variants:product_variants(*)
      ''').eq('id', id).single();

      final product = Product.fromJson(response);
      // Optional: Update specific item in cache if needed, but saveProducts usually handles lists
      return product;
    } catch (e) {
      // Fallback to cache if possible
      try {
        return _cache.getProducts().firstWhere((p) => p.id == id);
      } catch (_) {
        throw Exception('Failed to fetch product details: $e');
      }
    }
  }

  Future<List<Product>> fetchProductsByVendor(String vendorId) async {
    try {
      final response = await _supabase.from('products').select('''
        *,
        vendor:vendors(id, store_name, business_name, email, phone, status),
        category:categories(*),
        variants:product_variants(*)
      ''').eq('vendor_id', vendorId).eq('is_deleted', false).order('created_at', ascending: false);

      final data = response as List<dynamic>;
      return data.map((e) => Product.fromJson(e)).toList();
    } catch (e) {
      // Offline: filter from main cache
      final cached = _cache.getProducts().where((p) => p.vendorId == vendorId).toList();
      if (cached.isNotEmpty) return cached;
      throw Exception('Failed to fetch vendor products: $e');
    }
  }

  // --- Images ---

  Future<String?> uploadImage(File file, String bucket) async {
    try {
      final fileName = '${DateTime.now().millisecondsSinceEpoch}_${file.path.split(Platform.pathSeparator).last}';
      final path = fileName;
      
      await _supabase.storage.from(bucket).upload(
        path,
        file,
        fileOptions: const FileOptions(cacheControl: '3600', upsert: false),
      );
      
      final publicUrl = _supabase.storage.from(bucket).getPublicUrl(path);
      return publicUrl;
    } catch (e) {
      throw 'Image upload failed: $e';
    }
  }

  Future<Map<String, int>> fetchProductCounts() async {
    try {
      final response = await _supabase.from('products').select('category_id');
      final data = response as List<dynamic>;
      final counts = <String, int>{};
      for (var item in data) {
        final catId = item['category_id'] as String?;
        if (catId != null) {
          counts[catId] = (counts[catId] ?? 0) + 1;
        }
      }
      return counts;
    } catch (e) {
      // If offline, we can't really estimate counts well unless we check all cached products
      // But we can return empty or old cached values if we had a dedicated counts cache
      return {};
    }
  }

  Future<List<Category>> fetchCategories() async {
    // Offline first
    final cached = _cache.getCategories();
    if (cached.isNotEmpty) {
      // Return cache immediately? In provider we can handle it.
    }

    try {
      final response = await _supabase
          .from('categories')
          .select('*')
          .eq('is_deleted', false)
          .order('name', ascending: true);

      final categories = (response as List).map((e) => Category.fromJson(e)).toList();
      await _cache.saveCategories(categories);
      return categories;
    } catch (e) {
      if (cached.isNotEmpty) return cached;
      throw Exception('Failed to fetch categories: $e');
    }
  }

  Future<void> createCategory(Map<String, dynamic> data) async {
    try {
      await _supabase.from('categories').insert(data);
    } catch (e) {
      throw Exception('Failed to create category: $e');
    }
  }

  Future<void> updateCategory(String id, Map<String, dynamic> data) async {
    try {
      await _supabase.from('categories').update(data).eq('id', id);
    } catch (e) {
      throw Exception('Failed to update category: $e');
    }
  }

  Future<void> deleteCategory(String id) async {
    try {
      // Soft delete
      await _supabase.from('categories').update({'is_deleted': true}).eq('id', id);
    } catch (e) {
      throw Exception('Failed to delete category: $e');
    }
  }
}
