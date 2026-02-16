import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/config/app_config.dart';
import '../../address/data/address_repository.dart';
import '../../address/models/address_model.dart';
import '../../cart/controllers/cart_controller.dart';
import '../controllers/checkout_controller.dart';
import '../models/order_models.dart';
import '../widgets/coupon_input.dart';

class CheckoutScreen extends ConsumerStatefulWidget {
  const CheckoutScreen({super.key});

  static const routeName = '/checkout';

  @override
  ConsumerState<CheckoutScreen> createState() => _CheckoutScreenState();
}

class _CheckoutScreenState extends ConsumerState<CheckoutScreen> {
  final _formKey = GlobalKey<FormState>();

  // Address selection mode
  bool _useNewAddress = false;
  Address? _selectedAddress;
  String _paymentMethod = 'cod';

  // Coupon
  double _couponDiscount = 0;
  // ignore: unused_field
  String? _couponId;

  // Form fields for new address
  final _nameController = TextEditingController();
  final _phoneController = TextEditingController();
  final _addressController = TextEditingController();
  final _cityController = TextEditingController();
  final _zipController = TextEditingController();
  final _stateController = TextEditingController();

  @override
  void dispose() {
    _nameController.dispose();
    _phoneController.dispose();
    _addressController.dispose();
    _cityController.dispose();
    _zipController.dispose();
    _stateController.dispose();
    super.dispose();
  }

  OrderAddress _buildOrderAddress() {
    if (!_useNewAddress && _selectedAddress != null) {
      final addr = _selectedAddress!;
      return OrderAddress(
        fullName: addr.fullName,
        phone: addr.phone,
        addressLine1: addr.addressLine1,
        addressLine2: addr.addressLine2,
        city: addr.city,
        state: addr.state,
        zipCode: addr.pincode,
      );
    }
    return OrderAddress(
      fullName: _nameController.text,
      phone: _phoneController.text,
      addressLine1: _addressController.text,
      city: _cityController.text,
      state: _stateController.text,
      zipCode: _zipController.text,
    );
  }

  void _submitOrder() async {
    // If using new address, validate form
    if (_useNewAddress || _selectedAddress == null) {
      if (!_formKey.currentState!.validate()) return;
    }

    if (!_useNewAddress && _selectedAddress == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Please select or enter a delivery address'),
          backgroundColor: Colors.red,
        ),
      );
      return;
    }

    final address = _buildOrderAddress();
    final addressId = (!_useNewAddress && _selectedAddress != null)
        ? _selectedAddress!.id
        : null;

    await ref
        .read(checkoutControllerProvider.notifier)
        .placeOrder(
          address: address,
          paymentMethod: _paymentMethod,
          shippingAddressId: addressId,
        );
  }

  @override
  Widget build(BuildContext context) {
    ref.listen(checkoutControllerProvider, (previous, next) {
      next.whenOrNull(
        error: (err, st) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Error: $err'), backgroundColor: Colors.red),
          );
        },
        data: (_) {
          final result = ref
              .read(checkoutControllerProvider.notifier)
              .lastOrderResult;
          if (result != null) {
            context.go(
              '/order-confirmation',
              extra: {
                'orderId': result.orderId,
                'orderNumber': result.orderNumber,
                'paymentMethod': _paymentMethod,
              },
            );
          } else {
            context.go('/');
          }
        },
      );
    });

    final checkoutState = ref.watch(checkoutControllerProvider);
    final isLoading = checkoutState.isLoading;
    final cart = ref.watch(cartControllerProvider).asData?.value;

    if (cart == null || cart.items.isEmpty) {
      return Scaffold(
        appBar: AppBar(title: const Text('Checkout')),
        body: const Center(child: Text('Your cart is empty')),
      );
    }

    final subtotal = cart.calculatedTotal;
    const double freeShippingThreshold = 1999;
    const double shippingCharge = 99;
    final bool freeShipping = subtotal >= freeShippingThreshold;
    final double shipping = freeShipping ? 0 : shippingCharge;
    final double total = subtotal + shipping - _couponDiscount;

    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        title: const Text(
          'Checkout',
          style: TextStyle(fontWeight: FontWeight.bold),
        ),
        backgroundColor: Colors.white,
        foregroundColor: Colors.black87,
        elevation: 0,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _buildSectionHeader('1', 'Delivery Address'),
              const SizedBox(height: 16),
              _buildAddressSection(),

              const SizedBox(height: 32),
              _buildSectionHeader('2', 'Payment Method'),
              const SizedBox(height: 16),
              _buildPaymentCard(),

              const SizedBox(height: 32),
              _buildSectionHeader('3', 'Coupon Code'),
              const SizedBox(height: 16),
              CouponInputWidget(
                subtotal: subtotal,
                onApplied: (result) {
                  setState(() {
                    _couponDiscount = result.discount;
                    _couponId = result.couponId;
                  });
                },
                onRemoved: () {
                  setState(() {
                    _couponDiscount = 0;
                    _couponId = null;
                  });
                },
              ),

              const SizedBox(height: 32),
              _buildSectionHeader('4', 'Order Summary'),
              const SizedBox(height: 16),
              _buildSummaryCard(
                subtotal,
                shipping,
                total,
                freeShipping,
                freeShippingThreshold,
              ),

              const SizedBox(height: 40),
              _buildPlaceOrderButton(isLoading),
              const SizedBox(height: 40),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildSectionHeader(String number, String title) {
    return Row(
      children: [
        Container(
          width: 28,
          height: 28,
          decoration: BoxDecoration(
            color: Theme.of(context).primaryColor,
            shape: BoxShape.circle,
          ),
          child: Center(
            child: Text(
              number,
              style: const TextStyle(
                color: Colors.white,
                fontWeight: FontWeight.bold,
              ),
            ),
          ),
        ),
        const SizedBox(width: 12),
        Text(
          title.toUpperCase(),
          style: const TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.bold,
            letterSpacing: 1.1,
            color: Colors.black87,
          ),
        ),
      ],
    );
  }

  // ---------- ADDRESS SECTION ----------

  Widget _buildAddressSection() {
    final addressesAsync = ref.watch(addressListProvider);

    return addressesAsync.when(
      loading: () => const Center(
        child: Padding(
          padding: EdgeInsets.all(24),
          child: CircularProgressIndicator(),
        ),
      ),
      error: (err, _) {
        // On error, fall back to manual form
        return _buildAddressForm();
      },
      data: (addresses) {
        if (addresses.isEmpty) {
          // No saved addresses — show form directly
          return _buildAddressForm();
        }

        // Auto-select default address on first build
        if (_selectedAddress == null && !_useNewAddress) {
          WidgetsBinding.instance.addPostFrameCallback((_) {
            if (mounted && _selectedAddress == null) {
              setState(() {
                _selectedAddress = addresses.firstWhere(
                  (a) => a.isDefault,
                  orElse: () => addresses.first,
                );
              });
            }
          });
        }

        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Saved address cards
            ...addresses.map((addr) => _buildAddressCard(addr)),
            const SizedBox(height: 12),
            // "Use a new address" toggle
            InkWell(
              onTap: () {
                setState(() {
                  _useNewAddress = !_useNewAddress;
                  if (_useNewAddress) _selectedAddress = null;
                });
              },
              borderRadius: BorderRadius.circular(12),
              child: Container(
                width: double.infinity,
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                    color: _useNewAddress
                        ? Theme.of(context).primaryColor
                        : Colors.grey.shade200,
                    width: _useNewAddress ? 2 : 1,
                  ),
                ),
                child: Row(
                  children: [
                    Icon(
                      _useNewAddress
                          ? Icons.radio_button_checked
                          : Icons.radio_button_off,
                      color: _useNewAddress
                          ? Theme.of(context).primaryColor
                          : Colors.grey,
                      size: 20,
                    ),
                    const SizedBox(width: 12),
                    const Icon(Icons.add, size: 18),
                    const SizedBox(width: 8),
                    const Text(
                      'Use a new address',
                      style: TextStyle(fontWeight: FontWeight.w600),
                    ),
                  ],
                ),
              ),
            ),
            // New address form
            if (_useNewAddress) ...[
              const SizedBox(height: 16),
              _buildAddressForm(),
            ],
          ],
        );
      },
    );
  }

  Widget _buildAddressCard(Address addr) {
    final isSelected = !_useNewAddress && _selectedAddress?.id == addr.id;
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: InkWell(
        onTap: () {
          setState(() {
            _selectedAddress = addr;
            _useNewAddress = false;
          });
        },
        borderRadius: BorderRadius.circular(16),
        child: Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            border: Border.all(
              color: isSelected
                  ? Theme.of(context).primaryColor
                  : Colors.grey.shade200,
              width: isSelected ? 2 : 1,
            ),
            color: isSelected
                ? Theme.of(context).primaryColor.withValues(alpha: 0.04)
                : Colors.white,
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(
                isSelected
                    ? Icons.radio_button_checked
                    : Icons.radio_button_off,
                color: isSelected
                    ? Theme.of(context).primaryColor
                    : Colors.grey,
                size: 20,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Text(
                          addr.fullName,
                          style: const TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 15,
                          ),
                        ),
                        if (addr.isDefault) ...[
                          const SizedBox(width: 8),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: Colors.green.shade50,
                              borderRadius: BorderRadius.circular(4),
                            ),
                            child: Text(
                              'Default',
                              style: TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.bold,
                                color: Colors.green.shade700,
                              ),
                            ),
                          ),
                        ],
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 6,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.grey.shade100,
                            borderRadius: BorderRadius.circular(4),
                          ),
                          child: Text(
                            addr.typeLabel,
                            style: TextStyle(
                              fontSize: 10,
                              color: Colors.grey.shade600,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Text(
                      addr.formattedAddress,
                      style: TextStyle(
                        fontSize: 13,
                        color: Colors.grey.shade600,
                        height: 1.4,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      addr.phone,
                      style: TextStyle(
                        fontSize: 13,
                        color: Colors.grey.shade500,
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

  Widget _buildAddressForm() {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: Colors.grey.shade100),
      ),
      child: Column(
        children: [
          _buildTextField(_nameController, 'Full Name', Icons.person_outline),
          const SizedBox(height: 16),
          _buildTextField(
            _phoneController,
            'Phone Number',
            Icons.phone_android_outlined,
            keyboardType: TextInputType.phone,
          ),
          const SizedBox(height: 16),
          _buildTextField(
            _addressController,
            'Detailed Address',
            Icons.location_on_outlined,
            maxLines: 2,
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(child: _buildTextField(_cityController, 'City', null)),
              const SizedBox(width: 12),
              Expanded(
                child: _buildTextField(
                  _zipController,
                  'Pincode',
                  null,
                  keyboardType: TextInputType.number,
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          _buildTextField(_stateController, 'State', null),
        ],
      ),
    );
  }

  Widget _buildTextField(
    TextEditingController controller,
    String label,
    IconData? icon, {
    TextInputType? keyboardType,
    int maxLines = 1,
  }) {
    return TextFormField(
      controller: controller,
      keyboardType: keyboardType,
      maxLines: maxLines,
      decoration: InputDecoration(
        labelText: label,
        prefixIcon: icon != null ? Icon(icon, size: 20) : null,
        filled: true,
        fillColor: Colors.white,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: Colors.grey.shade100),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: Colors.grey.shade100),
        ),
      ),
      validator: (_useNewAddress || _selectedAddress == null)
          ? (v) => v?.isEmpty == true ? 'This field is required' : null
          : null,
    );
  }

  // ---------- PAYMENT ----------

  Widget _buildPaymentCard() {
    final hasRazorpay = AppConfig.razorpayKeyId.isNotEmpty;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: Colors.grey.shade100),
      ),
      child: Column(
        children: [
          if (hasRazorpay)
            RadioListTile<String>(
              value: 'razorpay',
              groupValue: _paymentMethod,
              onChanged: (val) {
                if (val != null) setState(() => _paymentMethod = val);
              },
              activeColor: Theme.of(context).primaryColor,
              title: const Text(
                'Pay Online',
                style: TextStyle(fontWeight: FontWeight.bold),
              ),
              subtitle: const Text('UPI, Card, Net Banking, Wallets'),
              secondary: const Icon(Icons.credit_card_outlined),
            ),
          if (hasRazorpay) const Divider(height: 1, indent: 16, endIndent: 16),
          RadioListTile<String>(
            value: 'cod',
            groupValue: _paymentMethod,
            onChanged: (val) {
              if (val != null) setState(() => _paymentMethod = val);
            },
            activeColor: Theme.of(context).primaryColor,
            title: const Text(
              'Cash on Delivery',
              style: TextStyle(fontWeight: FontWeight.bold),
            ),
            subtitle: const Text('Pay with cash when you receive your order'),
            secondary: const Icon(Icons.payments_outlined),
          ),
        ],
      ),
    );
  }

  // ---------- SUMMARY ----------

  Widget _buildSummaryCard(
    double subtotal,
    double shipping,
    double total,
    bool freeShipping,
    double freeShippingThreshold,
  ) {
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: Colors.black87,
        borderRadius: BorderRadius.circular(24),
        boxShadow: [
          BoxShadow(
            color: Theme.of(context).primaryColor.withValues(alpha: 0.2),
            blurRadius: 20,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text('Subtotal', style: TextStyle(color: Colors.white70)),
              Text(
                '₹${subtotal.toStringAsFixed(0)}',
                style: const TextStyle(color: Colors.white),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text('Shipping', style: TextStyle(color: Colors.white70)),
              freeShipping
                  ? const Text(
                      'FREE',
                      style: TextStyle(
                        color: Colors.green,
                        fontWeight: FontWeight.bold,
                      ),
                    )
                  : Text(
                      '₹${shipping.toStringAsFixed(0)}',
                      style: const TextStyle(color: Colors.white),
                    ),
            ],
          ),
          if (!freeShipping) ...[
            const SizedBox(height: 8),
            Text(
              'Add ₹${(freeShippingThreshold - subtotal).toStringAsFixed(0)} more for free shipping',
              style: TextStyle(fontSize: 11, color: Colors.amber.shade300),
            ),
          ],
          if (_couponDiscount > 0) ...[
            const SizedBox(height: 12),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Coupon Discount',
                  style: TextStyle(color: Colors.white70),
                ),
                Text(
                  '-₹${_couponDiscount.toStringAsFixed(0)}',
                  style: const TextStyle(
                    color: Colors.green,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ],
            ),
          ],
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 20),
            child: Divider(color: Colors.white24),
          ),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Grand Total',
                style: TextStyle(
                  color: Colors.white,
                  fontWeight: FontWeight.bold,
                  fontSize: 18,
                ),
              ),
              Text(
                '₹${total.toStringAsFixed(0)}',
                style: const TextStyle(
                  color: Colors.white,
                  fontWeight: FontWeight.w900,
                  fontSize: 24,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildPlaceOrderButton(bool isLoading) {
    return SizedBox(
      width: double.infinity,
      height: 60,
      child: FilledButton(
        onPressed: isLoading ? null : _submitOrder,
        style: FilledButton.styleFrom(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
        ),
        child: isLoading
            ? const SizedBox(
                height: 24,
                width: 24,
                child: CircularProgressIndicator(
                  color: Colors.white,
                  strokeWidth: 2.5,
                ),
              )
            : const Text(
                'Confirm Order',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
      ),
    );
  }
}
