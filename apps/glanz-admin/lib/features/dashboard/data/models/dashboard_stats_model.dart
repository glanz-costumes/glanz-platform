import 'package:hive/hive.dart';
import 'package:equatable/equatable.dart';

part 'dashboard_stats_model.g.dart';

@HiveType(typeId: 10)
class DashboardStats extends Equatable {
  const DashboardStats({
    this.totalProducts = 0,
    this.activeProducts = 0,
    this.totalOrders = 0,
    this.pendingOrders = 0,
    this.totalRevenue = 0,
    this.totalCommission = 0,
    this.vendorEarnings = 0,
    this.totalVendors = 0,
    this.activeVendors = 0,
    this.totalCustomers = 0,
  });

  @HiveField(0)
  final int totalProducts;
  @HiveField(1)
  final int activeProducts;
  @HiveField(2)
  final int totalOrders;
  @HiveField(3)
  final int pendingOrders;
  @HiveField(4)
  final double totalRevenue;
  @HiveField(5)
  final double totalCommission;
  @HiveField(6)
  final double vendorEarnings; // Amount payable to vendors for the selected period
  
  // New metrics
  @HiveField(7)
  final int totalVendors;
  @HiveField(8)
  final int activeVendors;
  @HiveField(9)
  final int totalCustomers;

  static const empty = DashboardStats();

  @override
  List<Object?> get props => [
        totalProducts,
        activeProducts,
        totalOrders,
        pendingOrders,
        totalRevenue,
        totalCommission,
        vendorEarnings,
        totalVendors,
        activeVendors,
        totalCustomers,
      ];
}
