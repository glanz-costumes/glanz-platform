import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../products/controllers/products_controller.dart';
import '../../products/models/product_models.dart';
import '../controllers/orders_controller.dart';
import '../data/create_order_service.dart';
import '../models/customer_models.dart';
import 'order_detail_screen.dart';

void _showToast(BuildContext context, String msg, {bool isSuccess = true}) {
  final overlay = Overlay.of(context);
  late OverlayEntry entry;
  entry = OverlayEntry(
    builder: (ctx) => Positioned(
      top: MediaQuery.of(ctx).padding.top + 16,
      left: 16,
      right: 16,
      child: Material(
        color: isSuccess ? const Color(0xFF22C55E) : const Color(0xFFEF4444),
        borderRadius: BorderRadius.circular(8),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          child: Text(msg, style: const TextStyle(color: Colors.white, fontSize: 14)),
        ),
      ),
    ),
  );
  overlay.insert(entry);
  Future.delayed(const Duration(seconds: 3), () => entry.remove());
}

String _formatCurrency(double amount) => '₹${amount.toStringAsFixed(0)}';

class _OrderItem {
  _OrderItem({
    required this.productId,
    this.variantId,
    required this.quantity,
    required this.unitPrice,
    this.product,
    this.variant,
  });

  final String productId;
  final String? variantId;
  int quantity;
  final double unitPrice;
  final ProductSummary? product;
  final ProductVariant? variant;

  String get displayName => product?.name ?? 'Product';
  String get variantLabel {
    if (variant == null) return '';
    return variant!.name ?? '${variant!.size ?? ''} ${variant!.color ?? ''}'.trim();
  }
  String? get imageUrl => variant?.imageUrl ?? product?.primaryImageUrl;
}

/// Create order screen – mirrors web-vendor create order flow.
/// Mobile-compact design with customer search, shipping address, product picker, order summary.
class CreateOrderScreen extends ConsumerStatefulWidget {
  const CreateOrderScreen({super.key});

  @override
  ConsumerState<CreateOrderScreen> createState() => _CreateOrderScreenState();
}

class _CreateOrderScreenState extends ConsumerState<CreateOrderScreen> {
  Customer? _selectedCustomer;
  final _shippingName = TextEditingController();
  final _shippingPhone = TextEditingController();
  final _addressLine1 = TextEditingController();
  final _addressLine2 = TextEditingController();
  final _landmark = TextEditingController();
  final _city = TextEditingController();
  final _state = TextEditingController();
  final _pincode = TextEditingController();
  final _country = TextEditingController(text: 'India');
  final _customerNotes = TextEditingController();
  final _vendorNotes = TextEditingController();
  final _shippingAmountController = TextEditingController(text: '0');
  final _discountAmountController = TextEditingController(text: '0');

  final List<_OrderItem> _orderItems = [];

  List<Customer> _customers = [];
  List<Customer> _filteredCustomers = [];
  final _customerSearchController = TextEditingController();
  bool _showCustomerDropdown = false;
  bool _customersLoading = false;
  bool _showAddCustomerForm = false;
  final _newCustomerEmail = TextEditingController();
  final _newCustomerPhone = TextEditingController();
  final _newCustomerName = TextEditingController();

  bool _showProductPicker = false;
  List<ProductSummary> _products = [];
  final _productSearchController = TextEditingController();
  bool _productsLoading = false;
  String? _productSearchQuery;

  bool _submitting = false;

  bool get _canSubmit {
    if (_selectedCustomer == null || _selectedCustomer!.email.trim().isEmpty) return false;
    final hasPhone = (_selectedCustomer!.phone?.trim().isNotEmpty ?? false) || _shippingPhone.text.trim().isNotEmpty;
    if (!hasPhone) return false;
    if (_orderItems.isEmpty) return false;
    if (_addressLine1.text.trim().isEmpty || _city.text.trim().isEmpty || _state.text.trim().isEmpty || _pincode.text.trim().isEmpty) return false;
    return true;
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _loadCustomers();
    });
  }

  @override
  void dispose() {
    _shippingName.dispose();
    _shippingPhone.dispose();
    _addressLine1.dispose();
    _addressLine2.dispose();
    _landmark.dispose();
    _city.dispose();
    _state.dispose();
    _pincode.dispose();
    _country.dispose();
    _customerNotes.dispose();
    _vendorNotes.dispose();
    _shippingAmountController.dispose();
    _discountAmountController.dispose();
    _customerSearchController.dispose();
    _newCustomerEmail.dispose();
    _newCustomerPhone.dispose();
    _newCustomerName.dispose();
    _productSearchController.dispose();
    super.dispose();
  }

  Future<void> _loadCustomers() async {
    setState(() => _customersLoading = true);
    try {
      final repo = ref.read(customersRepositoryProvider);
      if (repo == null) {
        debugPrint('[CreateOrder] customersRepositoryProvider is null (no vendor)');
        return;
      }
      final list = await repo.fetchCustomers();
      if (mounted) {
        setState(() => _customers = list);
        // Re-filter in case user typed while loading
        _filterCustomers(_customerSearchController.text);
      }
    } catch (e) {
      debugPrint('[CreateOrder] Failed to load customers: $e');
      if (mounted) {
        _showToast(context, 'Failed to load customers', isSuccess: false);
      }
    } finally {
      if (mounted) setState(() => _customersLoading = false);
    }
  }

  void _filterCustomers(String q) {
    final query = q.trim().toLowerCase();
    if (query.isEmpty) {
      setState(() {
        _filteredCustomers = [];
        _showCustomerDropdown = false;
      });
      return;
    }
    final filtered = _customers.where((c) {
      if (c.email.toLowerCase().contains(query)) return true;
      if (c.fullName != null && c.fullName!.toLowerCase().contains(query)) return true;
      if (c.phone != null && c.phone!.toLowerCase().contains(query)) return true;
      return false;
    }).toList();
    setState(() {
      _filteredCustomers = filtered;
      _showCustomerDropdown = true;
    });
  }

  Future<void> _selectCustomer(Customer c) async {
    setState(() {
      _selectedCustomer = c;
      _customerSearchController.text = c.email;
      _showCustomerDropdown = false;
      _showAddCustomerForm = false;
    });

    List<CustomerAddress> addresses = c.addresses;
    if (addresses.isEmpty) {
      final repo = ref.read(customersRepositoryProvider);
      if (repo != null) {
        addresses = await repo.fetchAddresses(c.id);
      }
    }

    final addr = addresses.isNotEmpty
        ? addresses.firstWhere(
            (a) => a.isDefault,
            orElse: () => addresses.first,
          )
        : null;

    if (addr != null) {
      _shippingName.text = addr.fullName;
      _shippingPhone.text = addr.phone;
      _addressLine1.text = addr.addressLine1;
      _addressLine2.text = addr.addressLine2 ?? '';
      _landmark.text = addr.landmark ?? '';
      _city.text = addr.city;
      _state.text = addr.state;
      _pincode.text = addr.pincode;
      _country.text = addr.country;
    } else {
      _shippingName.text = c.fullName ?? '';
      _shippingPhone.text = c.phone ?? '';
    }
    if (mounted) setState(() {});
  }

  void _clearCustomer() {
    setState(() {
      _selectedCustomer = null;
      _customerSearchController.clear();
    });
  }

  Future<void> _addCustomer() async {
    final email = _newCustomerEmail.text.trim();
    final phone = _newCustomerPhone.text.trim();
    if (email.isEmpty || phone.isEmpty) {
      _showToast(context, 'Email and phone are required', isSuccess: false);
      return;
    }
    setState(() => _customersLoading = true);
    try {
      final repo = ref.read(customersRepositoryProvider);
      if (repo == null) {
        if (mounted) _showToast(context, 'Not authenticated', isSuccess: false);
        return;
      }
      final result = await repo.addCustomer(
        email: email,
        phone: phone,
        name: _newCustomerName.text.trim().isEmpty ? null : _newCustomerName.text.trim(),
      );
      if (mounted) {
        await _loadCustomers();
        await _selectCustomer(result.customer);
        if (mounted) _showToast(context, result.existing ? 'Customer already exists' : 'Customer added');
      }
    } catch (e) {
      if (mounted) _showToast(context, e.toString().replaceFirst('Exception: ', ''), isSuccess: false);
    } finally {
      if (mounted) setState(() => _customersLoading = false);
    }
  }

  Future<void> _loadProducts() async {
    setState(() => _productsLoading = true);
    try {
      final repo = ref.read(productsRepositoryProvider);
      if (repo == null) {
        setState(() => _productsLoading = false);
        return;
      }
      final res = await repo.fetchProducts(
        search: (_productSearchQuery?.trim().isEmpty ?? true) ? null : _productSearchQuery,
        isActive: true,
        limit: 50,
      );
      if (mounted) setState(() => _products = res.products);
    } catch (_) {
      if (mounted) setState(() => _products = []);
    } finally {
      if (mounted) setState(() => _productsLoading = false);
    }
  }

  void _addProduct(ProductSummary product, [ProductVariant? variant]) {
    final unitPrice = variant?.price ?? product.basePrice;
    final variantId = variant?.id;
    final existing = _orderItems.indexWhere(
      (i) => i.productId == product.id && i.variantId == variantId,
    );
    if (existing >= 0) {
      setState(() => _orderItems[existing].quantity += 1);
    } else {
      setState(() => _orderItems.add(_OrderItem(
            productId: product.id,
            variantId: variantId,
            quantity: 1,
            unitPrice: unitPrice,
            product: product,
            variant: variant,
          )));
    }
    setState(() => _showProductPicker = false);
    if (mounted) _showToast(context, 'Product added');
  }

  void _updateQuantity(int index, int qty) {
    if (qty <= 0) return;
    setState(() => _orderItems[index].quantity = qty);
  }

  void _removeItem(int index) {
    setState(() => _orderItems.removeAt(index));
  }

  double get _subtotal {
    double sum = 0;
    for (final i in _orderItems) {
      sum += i.unitPrice * i.quantity;
    }
    return sum;
  }

  double get _shippingAmount => double.tryParse(_shippingAmountController.text) ?? 0;
  double get _discountAmount => double.tryParse(_discountAmountController.text) ?? 0;
  double get _taxAmount => (_subtotal * 0.18 * 100).round() / 100;
  double get _total => _subtotal + _shippingAmount + _taxAmount - _discountAmount;

  Future<void> _submit() async {
    if (!_canSubmit) return;

    final customerPhone = _selectedCustomer?.phone?.trim() ?? _shippingPhone.text.trim();
    if (customerPhone.isEmpty) {
      _showToast(context, 'Customer phone is required', isSuccess: false);
      return;
    }

    setState(() => _submitting = true);
    try {
      final service = ref.read(createOrderServiceProvider);
      if (service == null) {
        if (mounted) _showToast(context, 'Not authenticated', isSuccess: false);
        return;
      }
      final order = await service.createOrder(CreateOrderInput(
        customerEmail: _selectedCustomer!.email.trim(),
        customerPhone: customerPhone,
        customerName: _selectedCustomer!.fullName?.trim(),
        items: _orderItems.map((i) => CreateOrderItemInput(
              productId: i.productId,
              variantId: i.variantId,
              quantity: i.quantity,
              unitPrice: i.unitPrice,
            )).toList(),
        shippingAddress: CreateOrderShippingAddress(
          fullName: _shippingName.text.trim().isEmpty ? (_selectedCustomer!.fullName ?? 'Customer') : _shippingName.text.trim(),
          phone: _shippingPhone.text.trim(),
          addressLine1: _addressLine1.text.trim(),
          addressLine2: _addressLine2.text.trim().isEmpty ? null : _addressLine2.text.trim(),
          landmark: _landmark.text.trim().isEmpty ? null : _landmark.text.trim(),
          city: _city.text.trim(),
          state: _state.text.trim(),
          pincode: _pincode.text.trim(),
          country: _country.text.trim().isEmpty ? 'India' : _country.text.trim(),
        ),
        shippingAmount: _shippingAmount,
        discountAmount: _discountAmount,
        customerNotes: _customerNotes.text.trim().isEmpty ? null : _customerNotes.text.trim(),
        vendorNotes: _vendorNotes.text.trim().isEmpty ? null : _vendorNotes.text.trim(),
        paymentGateway: 'razorpay',
      ));

      if (mounted) {
        _showToast(context, 'Order ${order.orderNumber} created');
        ref.read(ordersControllerProvider.notifier).loadFirstPage();
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(builder: (_) => OrderDetailScreen(orderId: order.id)),
        );
      }
    } catch (e) {
      if (mounted) _showToast(context, e.toString().replaceFirst('Exception: ', ''), isSuccess: false);
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF6F6F7),
      appBar: AppBar(
        title: const Text('Create Order'),
        backgroundColor: Colors.white,
        foregroundColor: const Color(0xFF1A1F36),
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => Navigator.of(context).pop(),
        ),
      ),
      body: _buildForm(),
      bottomNavigationBar: _buildBottomBar(),
    );
  }

  Widget _buildForm() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _section('Customer', [
            _customerField(),
            if (_showAddCustomerForm) _addCustomerForm(),
          ]),
          const SizedBox(height: 12),
          _section('Shipping Address', [_shippingForm()]),
          const SizedBox(height: 12),
          _section('Order Items', [_orderItemsSection()]),
          const SizedBox(height: 12),
          _section('Notes', [_notesForm()]),
          const SizedBox(height: 12),
          _orderSummaryCard(),
          const SizedBox(height: 100),
        ],
      ),
    );
  }

  Widget _section(String title, List<Widget> children) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFE1E3E5)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600, color: Color(0xFF1A1F36))),
          const SizedBox(height: 12),
          ...children,
        ],
      ),
    );
  }

  Widget _customerField() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        TextField(
          controller: _customerSearchController,
          decoration: InputDecoration(
            hintText: 'Search by email, phone, name',
            prefixIcon: const Icon(Icons.search, size: 20),
            suffixIcon: _selectedCustomer != null
                ? IconButton(icon: const Icon(Icons.clear, size: 20), onPressed: _clearCustomer)
                : null,
            filled: true,
            fillColor: const Color(0xFFF8FAFC),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
          ),
          onChanged: _filterCustomers,
          onTap: () => _filterCustomers(_customerSearchController.text),
        ),
        if (_showCustomerDropdown && _filteredCustomers.isNotEmpty)
          Container(
            margin: const EdgeInsets.only(top: 4),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(8), boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.08), blurRadius: 8,
                offset: const Offset(0, 2))]),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxHeight: 200),
              child: ListView.builder(
                shrinkWrap: true,
                itemCount: _filteredCustomers.length,
                itemBuilder: (_, i) {
                  final c = _filteredCustomers[i];
                  return ListTile(
                    dense: true,
                    title: Text(c.email, style: const TextStyle(fontSize: 14)),
                    subtitle: Text('${c.fullName ?? ''} ${c.phone ?? ''}'.trim(), style: TextStyle(fontSize: 12, color: Colors.grey[600])),
                    onTap: () => _selectCustomer(c),
                  );
                },
              ),
            ),
          ),
        if (_showCustomerDropdown && _filteredCustomers.isEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: _customersLoading
                ? const Padding(
                    padding: EdgeInsets.symmetric(vertical: 12),
                    child: Center(child: SizedBox(width: 24, height: 24, child: CircularProgressIndicator(strokeWidth: 2))),
                  )
                : OutlinedButton.icon(
                    onPressed: () => setState(() { _showAddCustomerForm = true; _showCustomerDropdown = false; }),
                    icon: const Icon(Icons.add, size: 18),
                    label: const Text('Add new customer'),
                  ),
          ),
        if (_selectedCustomer != null)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(color: const Color(0xFFEFF6FF), borderRadius: BorderRadius.circular(8), border: Border.all(color: const Color(0xFF2563EB).withValues(alpha: 0.3))),
              child: Row(
                children: [
                  const Icon(Icons.check_circle, color: Color(0xFF2563EB), size: 20),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(_selectedCustomer!.email, style: const TextStyle(fontWeight: FontWeight.w500, fontSize: 14)),
                        if (_selectedCustomer!.fullName != null || _selectedCustomer!.phone != null)
                          Text('${_selectedCustomer!.fullName ?? ''} ${_selectedCustomer!.phone ?? ''}'.trim(),
                              style: TextStyle(fontSize: 12, color: Colors.grey[700])),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
      ],
    );
  }

  Widget _addCustomerForm() {
    return Padding(
      padding: const EdgeInsets.only(top: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          TextField(
            controller: _newCustomerEmail,
            keyboardType: TextInputType.emailAddress,
            decoration: const InputDecoration(labelText: 'Email *', filled: true, fillColor: Color(0xFFF8FAFC),
                border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(8)))),
          ),
          const SizedBox(height: 8),
          TextField(
            controller: _newCustomerPhone,
            keyboardType: TextInputType.phone,
            decoration: const InputDecoration(labelText: 'Phone *', filled: true, fillColor: Color(0xFFF8FAFC),
                border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(8)))),
          ),
          const SizedBox(height: 8),
          TextField(
            controller: _newCustomerName,
            decoration: const InputDecoration(labelText: 'Name', filled: true, fillColor: Color(0xFFF8FAFC),
                border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(8)))),
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: ElevatedButton(
                  onPressed: _customersLoading ? null : _addCustomer,
                  child: Text(_customersLoading ? 'Adding...' : 'Add'),
                ),
              ),
              const SizedBox(width: 8),
              TextButton(
                onPressed: () => setState(() { _showAddCustomerForm = false; _newCustomerEmail.clear(); _newCustomerPhone.clear(); _newCustomerName.clear(); }),
                child: const Text('Cancel'),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _shippingForm() {
    return Column(
      children: [
        _textField(_shippingName, 'Full name'),
        const SizedBox(height: 8),
        _textField(_shippingPhone, 'Phone'),
        const SizedBox(height: 8),
        _textField(_addressLine1, 'Address line 1 *'),
        const SizedBox(height: 8),
        _textField(_addressLine2, 'Address line 2'),
        const SizedBox(height: 8),
        _textField(_landmark, 'Landmark'),
        const SizedBox(height: 8),
        Row(
          children: [
            Expanded(child: _textField(_city, 'City *')),
            const SizedBox(width: 8),
            Expanded(child: _textField(_state, 'State *')),
          ],
        ),
        const SizedBox(height: 8),
        Row(
          children: [
            Expanded(child: _textField(_pincode, 'Pincode *')),
            const SizedBox(width: 8),
            Expanded(child: _textField(_country, 'Country')),
          ],
        ),
      ],
    );
  }

  Widget _textField(TextEditingController c, String label) {
    return TextField(
      controller: c,
      decoration: InputDecoration(
        labelText: label,
        filled: true,
        fillColor: const Color(0xFFF8FAFC),
        border: const OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(8))),
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
      ),
    );
  }

  Widget _orderItemsSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        OutlinedButton.icon(
          onPressed: () {
            setState(() {
              _showProductPicker = !_showProductPicker;
              if (_showProductPicker) _loadProducts();
            });
          },
          icon: Icon(_showProductPicker ? Icons.close : Icons.add, size: 18),
          label: Text(_showProductPicker ? 'Close product picker' : 'Add products'),
        ),
        if (_showProductPicker) _buildInlineProductPicker(),
        if (_orderItems.isEmpty && !_showProductPicker)
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 16),
            child: Center(child: Text('No items added', style: TextStyle(color: Color(0xFF94A3B8)))),
          )
        else
          ...List.generate(_orderItems.length, (i) {
            final item = _orderItems[i];
            return Padding(
              padding: const EdgeInsets.only(top: 8),
              child: Row(
                children: [
                  if (item.imageUrl != null)
                    ClipRRect(
                      borderRadius: BorderRadius.circular(8),
                      child: Image.network(item.imageUrl!, width: 48, height: 48, fit: BoxFit.cover, errorBuilder: (_, err, stack) => _placeholderImage()),
                    )
                  else
                    _placeholderImage(),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('${item.displayName}${item.variantLabel.isNotEmpty ? ' (${item.variantLabel})' : ''}',
                            style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w500), maxLines: 2, overflow: TextOverflow.ellipsis),
                        Text('${_formatCurrency(item.unitPrice)} × ${item.quantity} = ${_formatCurrency(item.unitPrice * item.quantity)}', style: TextStyle(fontSize: 12, color: Colors.grey[600])),
                      ],
                    ),
                  ),
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      IconButton(
                        icon: const Icon(Icons.remove_circle_outline, size: 20),
                        onPressed: item.quantity <= 1 ? null : () => _updateQuantity(i, item.quantity - 1),
                      ),
                      Text('${item.quantity}', style: const TextStyle(fontWeight: FontWeight.w600,
                          fontSize: 14)),
                      IconButton(
                        icon: const Icon(Icons.add_circle_outline, size: 20),
                        onPressed: () => _updateQuantity(i, item.quantity + 1),
                      ),
                      IconButton(icon: const Icon(Icons.delete_outline, size: 20, color: Color(0xFFEF4444)), onPressed: () => _removeItem(i)),
                    ],
                  ),
                ],
              ),
            );
          }),
      ],
    );
  }

  Widget _placeholderImage() => Container(
        width: 48,
        height: 48,
        decoration: BoxDecoration(color: const Color(0xFFE1E3E5), borderRadius: BorderRadius.circular(8)),
        child: const Icon(Icons.image, color: Color(0xFF94A3B8), size: 24),
      );

  Widget _notesForm() {
    return Column(
      children: [
        TextField(
          controller: _customerNotes,
          maxLines: 2,
          decoration: const InputDecoration(
            hintText: 'Customer notes',
            filled: true,
            fillColor: Color(0xFFF8FAFC),
            border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(8))),
          ),
        ),
        const SizedBox(height: 8),
        TextField(
          controller: _vendorNotes,
          maxLines: 2,
          decoration: const InputDecoration(
            hintText: 'Vendor notes (internal)',
            filled: true,
            fillColor: Color(0xFFF8FAFC),
            border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(8))),
          ),
        ),
      ],
    );
  }

  Widget _orderSummaryCard() {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFE1E3E5)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text('Order Summary', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600, color: Color(0xFF1A1F36))),
          const SizedBox(height: 12),
          _row('Subtotal', _formatCurrency(_subtotal)),
          const SizedBox(height: 12),
          Row(
            children: [
              const Text('Shipping', style: TextStyle(fontSize: 14, color: Color(0xFF64748B))),
              const SizedBox(width: 8),
              Expanded(
                child: TextField(
                  controller: _shippingAmountController,
                  keyboardType: TextInputType.number,
                  inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'[\d.]'))],
                  decoration: InputDecoration(
                    hintText: '0',
                    isDense: true,
                    filled: true,
                    fillColor: const Color(0xFFF8FAFC),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                    contentPadding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
                  ),
                  onChanged: (_) => setState(() {}),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          _row('Tax (18%)', _formatCurrency(_taxAmount)),
          const SizedBox(height: 8),
          Row(
            children: [
              const Text('Discount', style: TextStyle(fontSize: 14, color: Color(0xFF64748B))),
              const SizedBox(width: 8),
              Expanded(
                child: TextField(
                  controller: _discountAmountController,
                  keyboardType: TextInputType.number,
                  inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'[\d.]'))],
                  decoration: InputDecoration(
                    hintText: '0',
                    isDense: true,
                    filled: true,
                    fillColor: const Color(0xFFF8FAFC),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                    contentPadding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
                  ),
                  onChanged: (_) => setState(() {}),
                ),
              ),
            ],
          ),
          const Divider(height: 24),
          _row('Total', _formatCurrency(_total), bold: true),
          const SizedBox(height: 8),
          const Text('Payment: Razorpay (online only)', style: TextStyle(fontSize: 12, color: Color(0xFF94A3B8))),
        ],
      ),
    );
  }

  Widget _row(String label, String value, {bool bold = false}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: TextStyle(fontSize: 14, color: const Color(0xFF64748B), fontWeight: bold ? FontWeight.w600 : FontWeight.normal)),
        Text(value, style: TextStyle(fontSize: 14, fontWeight: bold ? FontWeight.w700 : FontWeight.w500, color: const Color(0xFF1A1F36))),
      ],
    );
  }

  Widget _buildBottomBar() {
    return Container(
      padding: EdgeInsets.fromLTRB(16, 12, 16, 12 + MediaQuery.of(context).padding.bottom),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(12)),
        boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.08), blurRadius: 8, offset: const Offset(0, -2))],
      ),
      child: SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text('Total', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
                Text(_formatCurrency(_total), style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: Color(0xFF2563EB))),
              ],
            ),
            const SizedBox(height: 12),
            SizedBox(
              width: double.infinity,
              child: FilledButton(
                onPressed: (_canSubmit && !_submitting) ? _submit : null,
                style: FilledButton.styleFrom(backgroundColor: const Color(0xFF2563EB), padding: const EdgeInsets.symmetric(vertical: 14)),
                child: Text(_submitting ? 'Creating...' : 'Create Order'),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildInlineProductPicker() {
    return Container(
      margin: const EdgeInsets.only(top: 12),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: const Color(0xFFE1E3E5)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          TextField(
            controller: _productSearchController,
            decoration: InputDecoration(
              hintText: 'Search products',
              prefixIcon: const Icon(Icons.search, size: 20),
              filled: true,
              fillColor: Colors.white,
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
              contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              isDense: true,
            ),
            onChanged: (v) {
              setState(() => _productSearchQuery = v);
              _loadProducts();
            },
          ),
          const SizedBox(height: 12),
          SizedBox(
            height: 280,
            child: _productsLoading
                ? const Center(child: SizedBox(width: 24, height: 24, child: CircularProgressIndicator(strokeWidth: 2)))
                : _products.isEmpty
                    ? const Center(child: Text('No products found', style: TextStyle(color: Color(0xFF94A3B8), fontSize: 14)))
                    : ListView.builder(
                        shrinkWrap: true,
                        itemCount: _products.length,
                        itemBuilder: (_, i) {
                          final p = _products[i];
                          final hasVariants = p.variants != null && p.variants!.where((v) => v.isAvailable).isNotEmpty;
                          return _buildProductTile(p, hasVariants);
                        },
                      ),
          ),
        ],
      ),
    );
  }

  Widget _buildProductTile(ProductSummary product, bool hasVariants) {
    final ph = Container(
      width: 40,
      height: 40,
      decoration: BoxDecoration(color: const Color(0xFFE1E3E5), borderRadius: BorderRadius.circular(6)),
      child: const Icon(Icons.image, color: Color(0xFF94A3B8), size: 20),
    );
    final leading = product.primaryImageUrl != null
        ? ClipRRect(
            borderRadius: BorderRadius.circular(6),
            child: Image.network(
              product.primaryImageUrl!,
              width: 40,
              height: 40,
              fit: BoxFit.cover,
              errorBuilder: (_, err, stack) => ph,
            ),
          )
        : ph;

    if (hasVariants) {
      final variantTiles = product.variants
              ?.where((v) => v.isAvailable)
              .map((v) => ListTile(
                    dense: true,
                    leading: v.imageUrl != null
                        ? Image.network(v.imageUrl!, width: 40, height: 40, fit: BoxFit.cover)
                        : null,
                    title: Text(v.name ?? '${v.size ?? ''} ${v.color ?? ''}'.trim()),
                    subtitle: Text('${_formatCurrency(v.price)} • Stock: ${v.stockQuantity}'),
                    onTap: () => _addProduct(product, v),
                  ))
              .toList() ??
          [];
      return ExpansionTile(
        tilePadding: const EdgeInsets.symmetric(horizontal: 0, vertical: 4),
        leading: leading,
        title: Text(product.name, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w500)),
        subtitle: Text(_formatCurrency(product.basePrice), style: const TextStyle(fontSize: 12, color: Color(0xFF2563EB))),
        children: [
          ListTile(
            dense: true,
            title: const Text('Default'),
            subtitle: Text(_formatCurrency(product.basePrice)),
            onTap: () => _addProduct(product),
          ),
          ...variantTiles,
        ],
      );
    }
    return ListTile(
      dense: true,
      contentPadding: const EdgeInsets.symmetric(horizontal: 0, vertical: 4),
      leading: leading,
      title: Text(product.name, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w500)),
      subtitle: Text(_formatCurrency(product.basePrice), style: const TextStyle(fontSize: 12, color: Color(0xFF2563EB))),
      trailing: const Icon(Icons.add_circle_outline, color: Color(0xFF2563EB), size: 22),
      onTap: () => _addProduct(product),
    );
  }
}
