import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../data/return_repository.dart';
import '../models/order_detail_models.dart';

const _primary = Color(0xFF2E338E);

const _returnReasons = [
  'Defective / Damaged product',
  'Wrong item received',
  'Size doesn\'t fit',
  'Quality not as expected',
  'Changed my mind',
  'Other',
];

class ReturnRequestScreen extends ConsumerStatefulWidget {
  const ReturnRequestScreen({super.key, required this.order});

  final OrderDetail order;

  static const routeName = 'return-request';

  @override
  ConsumerState<ReturnRequestScreen> createState() =>
      _ReturnRequestScreenState();
}

class _ReturnRequestScreenState extends ConsumerState<ReturnRequestScreen> {
  String _requestType = 'return';
  String? _selectedReason;
  final _detailsController = TextEditingController();
  final Set<String> _selectedItemIds = {};
  bool _submitting = false;

  @override
  void dispose() {
    _detailsController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_selectedItemIds.isEmpty) {
      _showError('Please select at least one item');
      return;
    }
    if (_selectedReason == null) {
      _showError('Please select a reason');
      return;
    }

    setState(() => _submitting = true);

    try {
      final repo = ref.read(returnRepositoryProvider);

      // Submit a request for each selected item
      for (final itemId in _selectedItemIds) {
        await repo.submitRequest(
          orderId: widget.order.id,
          orderItemId: itemId,
          requestType: _requestType,
          reason: _selectedReason!,
          details: _detailsController.text.trim().isNotEmpty
              ? _detailsController.text.trim()
              : null,
        );
      }

      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            _requestType == 'return'
                ? 'Return request submitted successfully'
                : 'Exchange request submitted successfully',
          ),
          backgroundColor: Colors.green,
        ),
      );

      context.pop(true); // Return true to indicate success
    } catch (e) {
      _showError('Failed to submit: $e');
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  void _showError(String msg) {
    ScaffoldMessenger.of(
      context,
    ).showSnackBar(SnackBar(content: Text(msg), backgroundColor: Colors.red));
  }

  @override
  Widget build(BuildContext context) {
    final items = widget.order.items.where((i) => !i.isReturned).toList();

    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        title: const Text(
          'Return / Exchange',
          style: TextStyle(fontWeight: FontWeight.bold),
        ),
        backgroundColor: Colors.white,
        foregroundColor: Colors.black87,
        elevation: 0,
        centerTitle: true,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Request type toggle
            _buildSectionLabel('REQUEST TYPE'),
            const SizedBox(height: 12),
            _buildTypeToggle(),

            const SizedBox(height: 28),

            // Select items
            _buildSectionLabel('SELECT ITEMS'),
            const SizedBox(height: 12),
            if (items.isEmpty)
              Container(
                padding: const EdgeInsets.all(24),
                decoration: BoxDecoration(
                  color: Colors.grey.shade50,
                  borderRadius: BorderRadius.circular(16),
                ),
                child: const Center(
                  child: Text(
                    'No eligible items for return',
                    style: TextStyle(color: Colors.grey),
                  ),
                ),
              )
            else
              ...items.map((item) => _buildItemTile(item)),

            const SizedBox(height: 28),

            // Reason
            _buildSectionLabel('REASON'),
            const SizedBox(height: 12),
            _buildReasonSelector(),

            const SizedBox(height: 28),

            // Additional details
            _buildSectionLabel('ADDITIONAL DETAILS (OPTIONAL)'),
            const SizedBox(height: 12),
            TextField(
              controller: _detailsController,
              maxLines: 4,
              decoration: InputDecoration(
                hintText: 'Provide any additional information...',
                hintStyle: TextStyle(color: Colors.grey.shade400, fontSize: 14),
                filled: true,
                fillColor: Colors.grey.shade50,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(16),
                  borderSide: BorderSide(color: Colors.grey.shade200),
                ),
                enabledBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(16),
                  borderSide: BorderSide(color: Colors.grey.shade200),
                ),
                focusedBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(16),
                  borderSide: const BorderSide(color: _primary),
                ),
              ),
            ),

            const SizedBox(height: 36),

            // Submit
            SizedBox(
              width: double.infinity,
              height: 56,
              child: FilledButton(
                onPressed: _submitting || _selectedItemIds.isEmpty
                    ? null
                    : _submit,
                style: FilledButton.styleFrom(
                  backgroundColor: _primary,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(16),
                  ),
                ),
                child: _submitting
                    ? const SizedBox(
                        width: 22,
                        height: 22,
                        child: CircularProgressIndicator(
                          strokeWidth: 2.5,
                          color: Colors.white,
                        ),
                      )
                    : Text(
                        _requestType == 'return'
                            ? 'Submit Return Request'
                            : 'Submit Exchange Request',
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
              ),
            ),

            const SizedBox(height: 40),
          ],
        ),
      ),
    );
  }

  Widget _buildSectionLabel(String label) {
    return Text(
      label,
      style: const TextStyle(
        fontSize: 12,
        fontWeight: FontWeight.bold,
        letterSpacing: 1.2,
        color: Colors.grey,
      ),
    );
  }

  Widget _buildTypeToggle() {
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: Colors.grey.shade100,
        borderRadius: BorderRadius.circular(16),
      ),
      child: Row(
        children: [
          Expanded(
            child: GestureDetector(
              onTap: () => setState(() => _requestType = 'return'),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 200),
                padding: const EdgeInsets.symmetric(vertical: 14),
                decoration: BoxDecoration(
                  color: _requestType == 'return'
                      ? Colors.white
                      : Colors.transparent,
                  borderRadius: BorderRadius.circular(12),
                  boxShadow: _requestType == 'return'
                      ? [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.06),
                            blurRadius: 4,
                            offset: const Offset(0, 2),
                          ),
                        ]
                      : null,
                ),
                child: Center(
                  child: Text(
                    'Return',
                    style: TextStyle(
                      fontWeight: FontWeight.w700,
                      color: _requestType == 'return'
                          ? _primary
                          : Colors.grey.shade500,
                    ),
                  ),
                ),
              ),
            ),
          ),
          Expanded(
            child: GestureDetector(
              onTap: () => setState(() => _requestType = 'exchange'),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 200),
                padding: const EdgeInsets.symmetric(vertical: 14),
                decoration: BoxDecoration(
                  color: _requestType == 'exchange'
                      ? Colors.white
                      : Colors.transparent,
                  borderRadius: BorderRadius.circular(12),
                  boxShadow: _requestType == 'exchange'
                      ? [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.06),
                            blurRadius: 4,
                            offset: const Offset(0, 2),
                          ),
                        ]
                      : null,
                ),
                child: Center(
                  child: Text(
                    'Exchange',
                    style: TextStyle(
                      fontWeight: FontWeight.w700,
                      color: _requestType == 'exchange'
                          ? _primary
                          : Colors.grey.shade500,
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildItemTile(OrderItemDetail item) {
    final isSelected = _selectedItemIds.contains(item.id);

    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: InkWell(
        onTap: () {
          setState(() {
            if (isSelected) {
              _selectedItemIds.remove(item.id);
            } else {
              _selectedItemIds.add(item.id);
            }
          });
        },
        borderRadius: BorderRadius.circular(16),
        child: Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            border: Border.all(
              color: isSelected ? _primary : Colors.grey.shade200,
              width: isSelected ? 2 : 1,
            ),
            color: isSelected ? _primary.withValues(alpha: 0.04) : Colors.white,
          ),
          child: Row(
            children: [
              // Checkbox
              Icon(
                isSelected ? Icons.check_circle : Icons.radio_button_unchecked,
                color: isSelected ? _primary : Colors.grey.shade400,
                size: 22,
              ),
              const SizedBox(width: 12),
              // Product image
              ClipRRect(
                borderRadius: BorderRadius.circular(10),
                child: item.productImageUrl != null
                    ? Image.network(
                        item.productImageUrl!,
                        width: 56,
                        height: 56,
                        fit: BoxFit.cover,
                        errorBuilder: (_, e, s) => Container(
                          width: 56,
                          height: 56,
                          color: Colors.grey.shade100,
                          child: const Icon(
                            Icons.image_outlined,
                            color: Colors.grey,
                          ),
                        ),
                      )
                    : Container(
                        width: 56,
                        height: 56,
                        color: Colors.grey.shade100,
                        child: const Icon(
                          Icons.image_outlined,
                          color: Colors.grey,
                        ),
                      ),
              ),
              const SizedBox(width: 12),
              // Product details
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      item.productName,
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                      ),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                    if (item.variantName != null) ...[
                      const SizedBox(height: 2),
                      Text(
                        item.variantName!,
                        style: TextStyle(
                          fontSize: 12,
                          color: Colors.grey.shade500,
                        ),
                      ),
                    ],
                    const SizedBox(height: 4),
                    Text(
                      '₹${item.unitPrice.toStringAsFixed(0)} × ${item.quantity}',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: Colors.grey.shade700,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildReasonSelector() {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.grey.shade100),
      ),
      child: Column(
        children: _returnReasons.map((reason) {
          final isSelected = _selectedReason == reason;
          return InkWell(
            onTap: () => setState(() => _selectedReason = reason),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
              decoration: BoxDecoration(
                border: Border(
                  bottom: reason != _returnReasons.last
                      ? BorderSide(color: Colors.grey.shade100)
                      : BorderSide.none,
                ),
              ),
              child: Row(
                children: [
                  Icon(
                    isSelected
                        ? Icons.radio_button_checked
                        : Icons.radio_button_off,
                    color: isSelected ? _primary : Colors.grey.shade400,
                    size: 20,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      reason,
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: isSelected
                            ? FontWeight.w600
                            : FontWeight.w400,
                        color: isSelected
                            ? const Color(0xFF111827)
                            : Colors.grey.shade600,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          );
        }).toList(),
      ),
    );
  }
}
