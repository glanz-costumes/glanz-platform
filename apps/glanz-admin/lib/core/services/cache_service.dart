import 'package:hive_flutter/hive_flutter.dart';
import '../../features/vendors/data/models/vendor_model.dart';
import '../../features/products/data/models/product_model.dart';
import '../../features/products/data/models/category_model.dart';
import '../../features/orders/data/models/order_model.dart';
import '../../features/dashboard/data/models/dashboard_stats_model.dart';
import '../../features/dashboard/data/models/order_summary_model.dart';

class CacheService {
  static const String vendorsBoxName = 'vendors';
  static const String productsBoxName = 'products';
  static const String categoriesBoxName = 'categories';
  static const String ordersBoxName = 'orders';
  static const String statsBoxName = 'dashboard_stats';
  static const String recentOrdersBoxName = 'recent_orders';

  static Future<void> init() async {
    await Hive.openBox<Vendor>(vendorsBoxName);
    await Hive.openBox<Product>(productsBoxName);
    await Hive.openBox<Category>(categoriesBoxName);
    await Hive.openBox<Order>(ordersBoxName);
    await Hive.openBox<DashboardStats>(statsBoxName);
    await Hive.openBox<OrderSummary>(recentOrdersBoxName);
  }

  // --- Vendors ---
  Box<Vendor> get _vendorsBox => Hive.box<Vendor>(vendorsBoxName);

  List<Vendor> getVendors() => _vendorsBox.values.toList();

  Future<void> saveVendors(List<Vendor> vendors) async {
    final Map<String, Vendor> vendorMap = {for (var v in vendors) v.id: v};
    await _vendorsBox.putAll(vendorMap);
  }

  Future<void> saveVendor(Vendor vendor) async {
    await _vendorsBox.put(vendor.id, vendor);
  }

  // --- Products ---
  Box<Product> get _productsBox => Hive.box<Product>(productsBoxName);

  List<Product> getProducts() => _productsBox.values.toList();

  Future<void> saveProducts(List<Product> products) async {
    final Map<String, Product> productMap = {for (var p in products) p.id: p};
    await _productsBox.putAll(productMap);
  }

  Future<void> saveProduct(Product product) async {
    await _productsBox.put(product.id, product);
  }

  // --- Categories ---
  Box<Category> get _categoriesBox => Hive.box<Category>(categoriesBoxName);

  List<Category> getCategories() => _categoriesBox.values.toList();

  Future<void> saveCategories(List<Category> categories) async {
    final Map<String, Category> categoryMap = {for (var c in categories) c.id: c};
    await _categoriesBox.putAll(categoryMap);
  }

  // --- Orders ---
  Box<Order> get _ordersBox => Hive.box<Order>(ordersBoxName);

  List<Order> getOrders() => _ordersBox.values.toList();

  Future<void> saveOrders(List<Order> orders) async {
    final Map<String, Order> orderMap = {for (var o in orders) o.id: o};
    await _ordersBox.putAll(orderMap);
  }

  Future<void> saveOrder(Order order) async {
    await _ordersBox.put(order.id, order);
  }

  // --- Dashboard ---
  Box<DashboardStats> get _statsBox => Hive.box<DashboardStats>(statsBoxName);
  Box<OrderSummary> get _recentOrdersBox => Hive.box<OrderSummary>(recentOrdersBoxName);

  DashboardStats? getStats(String key) => _statsBox.get(key);

  Future<void> saveStats(String key, DashboardStats stats) async {
    await _statsBox.put(key, stats);
  }

  List<OrderSummary> getRecentOrders() => _recentOrdersBox.values.toList();

  Future<void> saveRecentOrders(List<OrderSummary> orders) async {
    await _recentOrdersBox.clear();
    await _recentOrdersBox.addAll(orders);
  }

  // --- Utils ---
  Future<void> clearAll() async {
    await _vendorsBox.clear();
    await _productsBox.clear();
    await _categoriesBox.clear();
    await _ordersBox.clear();
    await _statsBox.clear();
    await _recentOrdersBox.clear();
  }
}
