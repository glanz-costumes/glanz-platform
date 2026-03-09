import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../core/config/app_config.dart';
import '../../address/data/address_repository.dart';
import '../../address/models/address_model.dart';
import '../../cart/controllers/cart_controller.dart';
import '../../cart/models/cart_models.dart';
import '../controllers/checkout_controller.dart';
import '../models/order_models.dart';

class CheckoutScreen extends ConsumerStatefulWidget {
  const CheckoutScreen({super.key});

  static const routeName = '/checkout';

  @override
  ConsumerState<CheckoutScreen> createState() => _CheckoutScreenState();
}

class _CheckoutScreenState extends ConsumerState<CheckoutScreen> {
  final _formKey = GlobalKey<FormState>();

  // Step: 1 = Address, 2 = Review & Payment
  int _currentStep = 1;

  // Address selection mode
  bool _useNewAddress = false;
  Address? _selectedAddress;
  final String _paymentMethod = 'razorpay';

  // Form fields for new address
  final _nameController = TextEditingController();
  final _phoneController = TextEditingController();
  final _addressController = TextEditingController();
  final _cityController = TextEditingController();
  final _zipController = TextEditingController();
  final _stateController = TextEditingController();

  double? _shippingCharge;
  double? _freeShippingThreshold;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _fetchVendorSettings();
    });
  }

  Future<void> _fetchVendorSettings() async {
    final cart = ref.read(cartControllerProvider).value;
    if (cart == null || cart.items.isEmpty) return;

    final vendorId = cart.items.first.product?.vendorId;
    if (vendorId == null) return;

    try {
      final response = await Supabase.instance.client
          .from('vendors')
          .select('shipping_charge, free_shipping_threshold')
          .eq('id', vendorId)
          .single();

      if (mounted) {
        setState(() {
          _shippingCharge = (response['shipping_charge'] as num?)?.toDouble();
          _freeShippingThreshold = (response['free_shipping_threshold'] as num?)
              ?.toDouble();
        });
      }
    } catch (e) {
      debugPrint('Error fetching vendor settings: $e');
    }
  }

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

  void _submitOrder(double shippingAmount, double totalAmount) async {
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
    String? addressId;

    if (!_useNewAddress && _selectedAddress != null) {
      addressId = _selectedAddress!.id;
    } else {
      // Save new address to addresses table for future use
      try {
        final savedAddress = await ref
            .read(addressRepositoryProvider)
            .addAddress(
              fullName: _nameController.text.trim(),
              phone: _phoneController.text.trim(),
              addressLine1: _addressController.text.trim(),
              city: _cityController.text.trim(),
              state: _stateController.text.trim(),
              pincode: _zipController.text.trim(),
              isDefault: true, // First address or new preferred
            );
        addressId = savedAddress.id;
        // Refresh address list for future checkouts
        ref.invalidate(addressListProvider);
      } catch (e) {
        // Don't block order if address save fails — proceed anyway
        debugPrint('Failed to save address: $e');
      }
    }

    await ref
        .read(checkoutControllerProvider.notifier)
        .placeOrder(
          address: address,
          paymentMethod: _paymentMethod,
          shippingAmount: shippingAmount,
          totalAmount: totalAmount,
          shippingAddressId: addressId,
        );
  }

  @override
  Widget build(BuildContext context) {
    ref.listen(checkoutControllerProvider, (previous, next) {
      // Only react to transitions from loading → data/error (i.e. after placeOrder)
      if (previous == null || !previous.isLoading) return;

      next.whenOrNull(
        error: (err, st) {
          final isCancelled = err is CheckoutException && err.isCancelled;

          if (isCancelled) {
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(
                content: Text('Payment cancelled. You can try again.'),
                backgroundColor: Colors.orange,
              ),
            );
          } else {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Text('Error: $err'),
                backgroundColor: Colors.red,
              ),
            );
          }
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
          }
        },
      );
    });

    final checkoutState = ref.watch(checkoutControllerProvider);
    final isLoading = checkoutState.isLoading;
    final cart = ref.watch(cartControllerProvider).value;

    if (cart == null || cart.items.isEmpty) {
      if (isLoading) {
        return const Scaffold(
          backgroundColor: Colors.white,
          body: Center(child: CircularProgressIndicator()),
        );
      }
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
        body: const Center(child: Text('Your cart is empty')),
      );
    }

    final subtotal = cart.calculatedTotal;
    final double freeShippingThreshold =
        _freeShippingThreshold ?? AppConfig.freeShippingThreshold;
    final double shippingCharge = _shippingCharge ?? AppConfig.shippingCharge;
    final bool freeShipping = subtotal > freeShippingThreshold;
    final double shipping = freeShipping ? 0 : shippingCharge;
    final double total = subtotal + shipping;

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
              // Step 1: Delivery Address
              _buildAddressStep(),

              // Step 2: Review & Payment (only visible after step 1)
              if (_currentStep >= 2) ...[
                const SizedBox(height: 24),
                _buildReviewAndPaymentStep(cart: cart, total: total),
              ],

              const SizedBox(height: 32),
              _buildOrderSummaryCard(
                cart: cart,
                subtotal: subtotal,
                shipping: shipping,
                total: total,
                freeShipping: freeShipping,
              ),

              const SizedBox(height: 40),
              _buildActionButton(
                isLoading: isLoading,
                shipping: shipping,
                total: total,
              ),

              // Secure checkout message
              const SizedBox(height: 16),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    Icons.shield_outlined,
                    size: 12,
                    color: Colors.grey.shade400,
                  ),
                  const SizedBox(width: 6),
                  Text(
                    'Safe and Secure Payments. Easy returns.',
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w500,
                      color: Colors.grey.shade400,
                      letterSpacing: 0.5,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 40),
            ],
          ),
        ),
      ),
    );
  }

  // ---------- STEP 1: ADDRESS ----------

  Widget _buildAddressStep() {
    final isActive = _currentStep == 1;

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(28),
        border: Border.all(color: Colors.grey.shade100),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 16,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        children: [
          // Header
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
            decoration: BoxDecoration(
              color: isActive ? _primary : Colors.grey.shade50,
              borderRadius: const BorderRadius.vertical(
                top: Radius.circular(28),
              ),
            ),
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 3,
                  ),
                  decoration: BoxDecoration(
                    color: isActive ? Colors.white : _primary,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    '1',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.bold,
                      color: isActive ? _primary : Colors.white,
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Text(
                  'DELIVERY ADDRESS',
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.bold,
                    color: isActive ? Colors.white : Colors.black87,
                    letterSpacing: 0.8,
                  ),
                ),
                const Spacer(),
                if (!isActive && _selectedAddress != null)
                  GestureDetector(
                    onTap: () => setState(() => _currentStep = 1),
                    child: Text(
                      'CHANGE',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                        color: _primary,
                        letterSpacing: 0.5,
                      ),
                    ),
                  ),
              ],
            ),
          ),
          // Content
          if (isActive)
            Padding(
              padding: const EdgeInsets.all(16),
              child: _buildAddressSection(),
            )
          else if (_selectedAddress != null)
            Padding(
              padding: const EdgeInsets.all(16),
              child: Row(
                children: [
                  Icon(
                    Icons.check_circle,
                    size: 18,
                    color: Colors.green.shade600,
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          _selectedAddress!.fullName,
                          style: const TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 14,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          '${_selectedAddress!.addressLine1}, '
                          '${_selectedAddress!.city} - ${_selectedAddress!.pincode}',
                          style: TextStyle(
                            fontSize: 12,
                            color: Colors.grey.shade600,
                          ),
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }

  // ---------- STEP 2: REVIEW & PAYMENT ----------

  Widget _buildReviewAndPaymentStep({
    required Cart cart,
    required double total,
  }) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(28),
        border: Border.all(color: Colors.grey.shade100),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 16,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
            decoration: BoxDecoration(
              color: _primary,
              borderRadius: const BorderRadius.vertical(
                top: Radius.circular(28),
              ),
            ),
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 3,
                  ),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    '2',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.bold,
                      color: _primary,
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                const Text(
                  'REVIEW & PAYMENT',
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.bold,
                    color: Colors.white,
                    letterSpacing: 0.8,
                  ),
                ),
              ],
            ),
          ),

          // Items review
          Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Items heading
                Row(
                  children: [
                    Text(
                      'ITEMS IN YOUR ORDER',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w900,
                        color: Colors.grey.shade900,
                        letterSpacing: 1.5,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Divider(color: Colors.grey.shade100, height: 1),
                    ),
                  ],
                ),
                const SizedBox(height: 20),

                // Item list
                ...cart.items.map((item) => _buildReviewItem(item)),

                const SizedBox(height: 24),

                // Payment method heading
                Row(
                  children: [
                    Text(
                      'PAYMENT METHOD',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w900,
                        color: Colors.grey.shade900,
                        letterSpacing: 1.5,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Divider(color: Colors.grey.shade100, height: 1),
                    ),
                  ],
                ),
                const SizedBox(height: 16),

                // Payment card
                _buildPaymentCard(),

                // Secure checkout
                const SizedBox(height: 20),
                Row(
                  children: [
                    Icon(
                      Icons.shield_outlined,
                      size: 14,
                      color: Colors.green.shade600,
                    ),
                    const SizedBox(width: 8),
                    Text(
                      'Fast & Secure SSL Encrypted Checkout',
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.bold,
                        color: Colors.green.shade600,
                        letterSpacing: 0.5,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildReviewItem(CartItem item) {
    final imageUrl = item.imageUrl;
    final itemTotal = item.price * item.quantity;

    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Row(
        children: [
          // Product image
          Container(
            width: 56,
            height: 70,
            decoration: BoxDecoration(
              color: Colors.grey.shade50,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: Colors.grey.shade100),
            ),
            clipBehavior: Clip.antiAlias,
            child: imageUrl != null
                ? Image.network(
                    imageUrl,
                    fit: BoxFit.cover,
                    errorBuilder: (context, error, stackTrace) => Icon(
                      Icons.image_outlined,
                      color: Colors.grey.shade300,
                      size: 20,
                    ),
                  )
                : Icon(
                    Icons.image_outlined,
                    color: Colors.grey.shade300,
                    size: 20,
                  ),
          ),
          const SizedBox(width: 14),
          // Product info
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  item.name,
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.bold,
                    color: Colors.black87,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 6),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        Text(
                          '${item.quantity} x',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.bold,
                            color: Colors.grey.shade500,
                          ),
                        ),
                        const SizedBox(width: 6),
                        Text(
                          '\u20b9${_currencyFormat.format(item.price.round())}',
                          style: const TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w900,
                            color: Colors.black87,
                          ),
                        ),
                      ],
                    ),
                    Text(
                      '\u20b9${_currencyFormat.format(itemTotal.round())}',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w900,
                        color: _primary,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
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
          // No saved addresses — auto-enable new address mode
          if (!_useNewAddress) {
            WidgetsBinding.instance.addPostFrameCallback((_) {
              if (mounted && !_useNewAddress) {
                setState(() => _useNewAddress = true);
              }
            });
          }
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
            formatters: [
              FilteringTextInputFormatter.digitsOnly,
              LengthLimitingTextInputFormatter(10),
            ],
            validator: (v) {
              if (v == null || v.isEmpty) return 'Phone number is required';
              if (v.length != 10) return 'Enter 10-digit number';
              return null;
            },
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
    List<TextInputFormatter>? formatters,
    String? Function(String?)? validator,
  }) {
    return TextFormField(
      controller: controller,
      keyboardType: keyboardType,
      maxLines: maxLines,
      inputFormatters: formatters,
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
      validator:
          validator ??
          ((_useNewAddress || _selectedAddress == null)
              ? (v) => v?.isEmpty == true ? 'This field is required' : null
              : null),
    );
  }

  // ---------- PAYMENT ----------

  static const _primary = Color(0xFF2E338E);

  Widget _buildPaymentCard() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: _primary.withValues(alpha: 0.04),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: _primary.withValues(alpha: 0.2)),
      ),
      child: Row(
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: _primary.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(12),
            ),
            child: const Icon(
              Icons.account_balance_wallet_outlined,
              color: _primary,
              size: 22,
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'UPI / Online Payment',
                  style: TextStyle(
                    fontWeight: FontWeight.w700,
                    fontSize: 15,
                    color: Color(0xFF111827),
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  'UPI, Cards, Net Banking, Wallets',
                  style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
                ),
              ],
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
              color: Colors.green.shade50,
              borderRadius: BorderRadius.circular(6),
            ),
            child: Text(
              'SECURE',
              style: TextStyle(
                fontSize: 9,
                fontWeight: FontWeight.w800,
                color: Colors.green.shade700,
                letterSpacing: 0.5,
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ---------- ORDER SUMMARY (web-matching) ----------

  static final _currencyFormat = NumberFormat('#,##,###', 'en_IN');

  double _calculateTotalDiscount(List<CartItem> items) {
    return items.fold(0.0, (sum, item) {
      final original = item.variant?.compareAtPrice ?? item.price;
      return sum + (original - item.price) * item.quantity;
    });
  }

  Widget _buildOrderSummaryCard({
    required Cart cart,
    required double subtotal,
    required double shipping,
    required double total,
    required bool freeShipping,
  }) {
    final totalDiscount = _calculateTotalDiscount(cart.items);
    final originalPrice = subtotal + totalDiscount;

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(28),
        border: Border.all(color: Colors.grey.shade100),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.06),
            blurRadius: 20,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
            decoration: BoxDecoration(
              color: Colors.grey.shade50,
              borderRadius: const BorderRadius.vertical(
                top: Radius.circular(28),
              ),
              border: Border(bottom: BorderSide(color: Colors.grey.shade100)),
            ),
            child: Text(
              'Order Summary',
              style: GoogleFonts.playfairDisplay(
                fontSize: 18,
                fontWeight: FontWeight.w900,
                color: Colors.grey.shade900,
                letterSpacing: -0.3,
              ),
            ),
          ),

          // Price details
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              children: [
                // Price (X items)
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Price (${cart.items.length} ${cart.items.length == 1 ? 'item' : 'items'})',
                      style: TextStyle(
                        fontSize: 13,
                        color: Colors.grey.shade900,
                      ),
                    ),
                    Text(
                      '₹${_currencyFormat.format(originalPrice.round())}',
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w500,
                        color: Colors.black87,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),

                // Discount
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Discount',
                      style: TextStyle(
                        fontSize: 13,
                        color: Colors.grey.shade900,
                      ),
                    ),
                    Text(
                      '− ₹${_currencyFormat.format(totalDiscount.round())}',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w500,
                        color: Colors.green.shade600,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),

                // Delivery Charges
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Delivery Charges',
                      style: TextStyle(
                        fontSize: 13,
                        color: Colors.grey.shade900,
                      ),
                    ),
                    Text(
                      freeShipping ? 'Free' : '₹${shipping.round()}',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w500,
                        color: Colors.green.shade600,
                      ),
                    ),
                  ],
                ),

                // Divider
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  child: Divider(color: Colors.grey.shade100, height: 1),
                ),

                // Total Payable
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Total Payable',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w900,
                        color: Colors.grey.shade900,
                        letterSpacing: -0.3,
                      ),
                    ),
                    Text(
                      '₹${_currencyFormat.format(total.round())}',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w900,
                        color: Colors.grey.shade900,
                        letterSpacing: -0.3,
                      ),
                    ),
                  ],
                ),

                // Delivering To (if address selected)
                if (_selectedAddress != null) ...[
                  Padding(
                    padding: const EdgeInsets.only(top: 20),
                    child: Container(
                      padding: const EdgeInsets.only(top: 20),
                      decoration: BoxDecoration(
                        border: Border(
                          top: BorderSide(color: Colors.grey.shade100),
                        ),
                      ),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Container(
                            margin: const EdgeInsets.only(top: 2),
                            padding: const EdgeInsets.all(4),
                            decoration: BoxDecoration(
                              color: Colors.green.shade50,
                              borderRadius: BorderRadius.circular(6),
                            ),
                            child: Icon(
                              Icons.check,
                              size: 12,
                              color: Colors.green.shade600,
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'DELIVERING TO',
                                  style: TextStyle(
                                    fontSize: 9,
                                    fontWeight: FontWeight.w900,
                                    color: Colors.grey.shade400,
                                    letterSpacing: 1.5,
                                  ),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  _selectedAddress!.fullName,
                                  style: const TextStyle(
                                    fontSize: 13,
                                    fontWeight: FontWeight.bold,
                                    color: Colors.black87,
                                  ),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                ),
                                Text(
                                  '${_selectedAddress!.city}, ${_selectedAddress!.pincode}',
                                  style: TextStyle(
                                    fontSize: 12,
                                    color: Colors.grey.shade500,
                                  ),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),

          // Savings message
          if (totalDiscount > 0)
            Container(
              width: double.infinity,
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
              decoration: BoxDecoration(
                border: Border(top: BorderSide(color: Colors.grey.shade100)),
              ),
              child: Text(
                'You will save ₹${_currencyFormat.format(totalDiscount.round())} on this order',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w500,
                  color: Colors.green.shade600,
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildActionButton({
    required bool isLoading,
    required double shipping,
    required double total,
  }) {
    final bool isStep1 = _currentStep == 1;
    final bool canContinue = _selectedAddress != null || _useNewAddress;

    return Column(
      children: [
        SizedBox(
          width: double.infinity,
          height: 56,
          child: FilledButton(
            onPressed: isLoading
                ? null
                : isStep1
                ? () {
                    // Validate address selection
                    if (_useNewAddress) {
                      if (!_formKey.currentState!.validate()) return;
                    } else if (_selectedAddress == null) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text(
                            'Please select or enter a delivery address',
                          ),
                          backgroundColor: Colors.red,
                        ),
                      );
                      return;
                    }
                    setState(() => _currentStep = 2);
                  }
                : () => _submitOrder(shipping, total),
            style: FilledButton.styleFrom(
              backgroundColor: (isStep1 && !canContinue)
                  ? Colors.grey.shade200
                  : _primary,
              foregroundColor: (isStep1 && !canContinue)
                  ? Colors.grey.shade400
                  : Colors.white,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(20),
              ),
              elevation: (isStep1 && !canContinue) ? 0 : 8,
              shadowColor: _primary.withValues(alpha: 0.3),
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
                : isStep1
                ? const Text(
                    'CONTINUE TO PAYMENT',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 1.5,
                    ),
                  )
                : Text(
                    'Pay \u20b9${_currencyFormat.format(total.round())}',
                    style: const TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.5,
                    ),
                  ),
          ),
        ),
        // Helper message when no address selected
        if (isStep1 && _selectedAddress == null && !_useNewAddress) ...[
          const SizedBox(height: 8),
          Text(
            'Please select/add an address to continue',
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w500,
              color: Colors.red.shade400,
            ),
          ),
        ],
      ],
    );
  }
}
