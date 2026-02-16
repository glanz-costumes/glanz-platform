import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

final returnRepositoryProvider = Provider<ReturnRepository>((ref) {
  return ReturnRepository(Supabase.instance.client);
});

class ReturnRepository {
  ReturnRepository(this._client);

  final SupabaseClient _client;

  /// Submit a return/exchange request for an order item.
  Future<void> submitRequest({
    required String orderId,
    required String orderItemId,
    required String requestType, // 'return' or 'exchange'
    required String reason,
    String? details,
  }) async {
    final userId = _client.auth.currentUser?.id;
    if (userId == null) throw Exception('Not authenticated');

    await _client.from('return_requests').insert({
      'order_id': orderId,
      'order_item_id': orderItemId,
      'user_id': userId,
      'request_type': requestType,
      'reason': reason,
      'details': details,
    });
  }

  /// Fetch return requests for a given order.
  Future<List<ReturnRequest>> getRequestsForOrder(String orderId) async {
    final rows = await _client
        .from('return_requests')
        .select()
        .eq('order_id', orderId)
        .order('created_at', ascending: false);

    return rows.map((r) => ReturnRequest.fromJson(r)).toList();
  }
}

class ReturnRequest {
  final String id;
  final String orderId;
  final String orderItemId;
  final String requestType;
  final String reason;
  final String? details;
  final String status;
  final String? adminNotes;
  final DateTime createdAt;

  const ReturnRequest({
    required this.id,
    required this.orderId,
    required this.orderItemId,
    required this.requestType,
    required this.reason,
    this.details,
    required this.status,
    this.adminNotes,
    required this.createdAt,
  });

  factory ReturnRequest.fromJson(Map<String, dynamic> json) {
    return ReturnRequest(
      id: json['id'] as String,
      orderId: json['order_id'] as String,
      orderItemId: json['order_item_id'] as String,
      requestType: json['request_type'] as String,
      reason: json['reason'] as String,
      details: json['details'] as String?,
      status: json['status'] as String,
      adminNotes: json['admin_notes'] as String?,
      createdAt: DateTime.parse(json['created_at'] as String),
    );
  }
}
