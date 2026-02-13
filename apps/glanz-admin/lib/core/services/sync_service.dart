import 'package:supabase_flutter/supabase_flutter.dart';
import 'cache_service.dart';
import '../../features/vendors/data/models/vendor_model.dart';
import '../../features/products/data/models/product_model.dart';
import '../../features/categories/data/models/category_model.dart';
import '../../features/orders/data/models/order_model.dart';

class SyncService {
  final SupabaseClient _supabase;
  final CacheService _cache;

  SyncService(this._supabase, this._cache);

  void init() {
    _subscribeToVendors();
    _subscribeToProducts();
    _subscribeToCategories();
    _subscribeToOrders();
  }

  void _subscribeToVendors() {
    _supabase.channel('vendors_changes').onPostgresChanges(
      event: PostgresChangeEvent.all,
      schema: 'public',
      table: 'vendors',
      callback: (payload) async {
        if (payload.newRecord.isNotEmpty) {
          final vendor = Vendor.fromJson(payload.newRecord);
          await _cache.saveVendor(vendor);
        }
      },
    ).subscribe();
  }

  void _subscribeToProducts() {
    _supabase.channel('products_changes').onPostgresChanges(
      event: PostgresChangeEvent.all,
      schema: 'public',
      table: 'products',
      callback: (payload) async {
        if (payload.newRecord.isNotEmpty) {
          final product = Product.fromJson(payload.newRecord);
          await _cache.saveProduct(product);
        }
      },
    ).subscribe();
  }

  void _subscribeToCategories() {
    _supabase.channel('categories_changes').onPostgresChanges(
      event: PostgresChangeEvent.all,
      schema: 'public',
      table: 'categories',
      callback: (payload) async {
        if (payload.newRecord.isNotEmpty) {
          final category = Category.fromJson(payload.newRecord);
          final existing = _cache.getCategories();
          final index = existing.indexWhere((c) => c.id == category.id);
          if (index != -1) {
            category.productCount = existing[index].productCount;
            category.children = existing[index].children;
          }
          await _cache.saveCategories([category]);
        }
      },
    ).subscribe();
  }

  void _subscribeToOrders() {
    _supabase.channel('orders_changes').onPostgresChanges(
      event: PostgresChangeEvent.all,
      schema: 'public',
      table: 'orders',
      callback: (payload) async {
        if (payload.newRecord.isNotEmpty) {
          final order = Order.fromJson(payload.newRecord);
          await _cache.saveOrder(order);
        }
      },
    ).subscribe();
  }
}
