import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/services/dio_client.dart';

const _primary = Color(0xFF2E338E);

/// Result of a coupon validation.
class CouponResult {
  final String couponId;
  final String code;
  final String description;
  final double discount;

  const CouponResult({
    required this.couponId,
    required this.code,
    required this.description,
    required this.discount,
  });
}

class CouponInputWidget extends ConsumerStatefulWidget {
  const CouponInputWidget({
    super.key,
    required this.subtotal,
    required this.onApplied,
    required this.onRemoved,
  });

  final double subtotal;
  final ValueChanged<CouponResult> onApplied;
  final VoidCallback onRemoved;

  @override
  ConsumerState<CouponInputWidget> createState() => _CouponInputWidgetState();
}

class _CouponInputWidgetState extends ConsumerState<CouponInputWidget> {
  final _controller = TextEditingController();
  bool _loading = false;
  String? _error;
  CouponResult? _applied;

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _applyCoupon() async {
    final code = _controller.text.trim();
    if (code.isEmpty) {
      setState(() => _error = 'Enter a coupon code');
      return;
    }

    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      final dio = ref.read(dioClientProvider);
      final response = await dio.post(
        '/api/coupons/validate',
        data: {'code': code, 'subtotal': widget.subtotal},
      );

      final data = response.data as Map<String, dynamic>;
      final valid = data['valid'] as bool? ?? false;

      if (!valid) {
        setState(() {
          _error = data['error'] as String? ?? 'Invalid coupon';
          _loading = false;
        });
        return;
      }

      final coupon = CouponResult(
        couponId: data['coupon_id'] as String,
        code: code.toUpperCase(),
        description: data['description'] as String? ?? code,
        discount: (data['discount'] as num).toDouble(),
      );

      setState(() {
        _applied = coupon;
        _loading = false;
      });

      widget.onApplied(coupon);
    } catch (e) {
      debugPrint('Coupon validation error: $e');
      setState(() {
        _error = 'Failed to validate coupon';
        _loading = false;
      });
    }
  }

  void _removeCoupon() {
    setState(() {
      _applied = null;
      _error = null;
      _controller.clear();
    });
    widget.onRemoved();
  }

  @override
  Widget build(BuildContext context) {
    if (_applied != null) {
      return _buildAppliedCard();
    }
    return _buildInputCard();
  }

  Widget _buildInputCard() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.grey.shade100),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(Icons.local_offer_outlined, size: 18, color: _primary),
              const SizedBox(width: 8),
              const Text(
                'Have a coupon?',
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                  color: Color(0xFF111827),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _controller,
                  textCapitalization: TextCapitalization.characters,
                  decoration: InputDecoration(
                    hintText: 'Enter code',
                    hintStyle: TextStyle(
                      color: Colors.grey.shade400,
                      fontSize: 14,
                    ),
                    filled: true,
                    fillColor: Colors.grey.shade50,
                    contentPadding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 12,
                    ),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide: BorderSide(color: Colors.grey.shade200),
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide: BorderSide(color: Colors.grey.shade200),
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide: const BorderSide(color: _primary),
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 12),
              SizedBox(
                height: 48,
                child: FilledButton(
                  onPressed: _loading ? null : _applyCoupon,
                  style: FilledButton.styleFrom(
                    backgroundColor: _primary,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                  child: _loading
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: Colors.white,
                          ),
                        )
                      : const Text(
                          'Apply',
                          style: TextStyle(fontWeight: FontWeight.bold),
                        ),
                ),
              ),
            ],
          ),
          if (_error != null) ...[
            const SizedBox(height: 8),
            Text(
              _error!,
              style: const TextStyle(fontSize: 12, color: Colors.red),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildAppliedCard() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFFF0FDF4),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFDCFCE7)),
      ),
      child: Row(
        children: [
          Icon(Icons.check_circle, size: 24, color: Colors.green.shade600),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  _applied!.code,
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: Colors.green.shade800,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  '₹${_applied!.discount.toStringAsFixed(0)} off • ${_applied!.description}',
                  style: TextStyle(fontSize: 12, color: Colors.green.shade700),
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: _removeCoupon,
            icon: Icon(Icons.close, size: 20, color: Colors.green.shade700),
            padding: EdgeInsets.zero,
            constraints: const BoxConstraints(),
          ),
        ],
      ),
    );
  }
}
