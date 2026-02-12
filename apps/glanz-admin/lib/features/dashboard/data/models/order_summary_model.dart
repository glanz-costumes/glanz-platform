import 'package:hive/hive.dart';
import 'package:equatable/equatable.dart';

part 'order_summary_model.g.dart';

@HiveType(typeId: 11)
class OrderSummary extends Equatable {
  const OrderSummary({
    required this.id,
    required this.orderNumber,
    required this.status,
    required this.totalAmount,
    required this.createdAt,
  });

  @HiveField(0)
  final String id;
  @HiveField(1)
  final String orderNumber;
  @HiveField(2)
  final String status;
  @HiveField(3)
  final double totalAmount;
  @HiveField(4)
  final DateTime createdAt;

  factory OrderSummary.fromMap(Map<String, dynamic> map) {
    return OrderSummary(
      id: map['id'] as String,
      orderNumber: (map['order_number'] ?? '').toString(),
      status: (map['status'] as String?) ?? 'unknown',
      totalAmount: (num.tryParse(map['total_amount']?.toString() ?? '0') ?? 0).toDouble(),
      createdAt: DateTime.tryParse(map['created_at']?.toString() ?? '') ?? DateTime.now(),
    );
  }

  @override
  List<Object?> get props => [id, orderNumber, status, totalAmount, createdAt];
}
