import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../controllers/store_controller.dart';

class StoreScreen extends ConsumerStatefulWidget {
  const StoreScreen({super.key});

  @override
  ConsumerState<StoreScreen> createState() => _StoreScreenState();
}

class _StoreScreenState extends ConsumerState<StoreScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;

  final _formKey = GlobalKey<FormState>();
  final _storeNameController = TextEditingController();
  final _ownerNameController = TextEditingController();
  final _descriptionController = TextEditingController();
  final _emailController = TextEditingController();
  final _phoneController = TextEditingController();
  final _addressController = TextEditingController();
  final _cityController = TextEditingController();
  final _stateController = TextEditingController();
  final _pincodeController = TextEditingController();
  final _countryController = TextEditingController(text: 'India');

  final _businessNameController = TextEditingController();
  final _gstController = TextEditingController();
  final _panController = TextEditingController();

  final _bankAccountNameController = TextEditingController();
  final _bankNameController = TextEditingController();
  final _bankAccountNumberController = TextEditingController();
  final _bankIfscController = TextEditingController();
  final _bankUpiController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
    final controller = ref.read(storeControllerProvider.notifier);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      controller.loadProfile().then((_) {
        if (!mounted) return;
        _syncFromState();
      });
    });
  }

  @override
  void dispose() {
    _tabController.dispose();
    _storeNameController.dispose();
    _ownerNameController.dispose();
    _descriptionController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    _addressController.dispose();
    _cityController.dispose();
    _stateController.dispose();
    _pincodeController.dispose();
    _countryController.dispose();
    _businessNameController.dispose();
    _gstController.dispose();
    _panController.dispose();
    _bankAccountNameController.dispose();
    _bankNameController.dispose();
    _bankAccountNumberController.dispose();
    _bankIfscController.dispose();
    _bankUpiController.dispose();
    super.dispose();
  }

  void _syncFromState() {
    if (!mounted) return;
    final state = ref.read(storeControllerProvider);
    final p = state.profile;
    if (p == null) return;
    _storeNameController.text = p.storeName;
    _ownerNameController.text = p.ownerName ?? '';
    _descriptionController.text = p.description ?? '';
    _emailController.text = p.email ?? '';
    _phoneController.text = p.phone ?? '';
    _addressController.text = p.addressLine1 ?? '';
    _cityController.text = p.city ?? '';
    _stateController.text = p.state ?? '';
    _pincodeController.text = p.pincode ?? '';
    _countryController.text = p.country ?? 'India';
    _businessNameController.text = p.businessName ?? '';
    _gstController.text = p.gstNumber ?? '';
    _panController.text = p.panNumber ?? '';
    _bankAccountNameController.text = p.bankAccountHolderName ?? '';
    _bankNameController.text = p.bankName ?? '';
    _bankAccountNumberController.text = p.bankAccountNumber ?? '';
    _bankIfscController.text = p.bankIfscCode ?? '';
    _bankUpiController.text = p.bankUpi ?? '';
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    final controller = ref.read(storeControllerProvider.notifier);
    final ok = await controller.saveProfile({
      'store_name': _storeNameController.text.trim(),
      'owner_name': _ownerNameController.text.trim(),
      'description': _descriptionController.text.trim(),
      'email': _emailController.text.trim(),
      'phone': _phoneController.text.trim(),
      'address_line1': _addressController.text.trim(),
      'city': _cityController.text.trim(),
      'state': _stateController.text.trim(),
      'pincode': _pincodeController.text.trim(),
      'country': _countryController.text.trim(),
      'business_name': _businessNameController.text.trim(),
      'gst_number': _gstController.text.trim(),
      'pan_number': _panController.text.trim(),
      'bank_account_holder_name': _bankAccountNameController.text.trim(),
      'bank_name': _bankNameController.text.trim(),
      'bank_account_number': _bankAccountNumberController.text.trim(),
      'bank_ifsc_code': _bankIfscController.text.trim(),
      'bank_upi': _bankUpiController.text.trim(),
    });

    if (!mounted) return;
    final state = ref.read(storeControllerProvider);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          ok ? 'Store profile saved' : (state.errorMessage ?? 'Failed to save'),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(storeControllerProvider);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Store management',
                    style: TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.w600,
                      color: Color(0xFF202223),
                    ),
                  ),
                  SizedBox(height: 4),
                  Text(
                    'Manage your store details and branding',
                    style: TextStyle(
                      fontSize: 13,
                      color: Color(0xFF6D7175),
                    ),
                  ),
                ],
              ),
              FilledButton.icon(
                onPressed: state.isSaving ? null : _save,
                icon: state.isSaving
                    ? const SizedBox(
                        width: 16,
                        height: 16,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : const Icon(Icons.save_outlined),
                label: const Text('Save changes'),
              ),
            ],
          ),
        ),
        TabBar(
          controller: _tabController,
          labelColor: const Color(0xFF2563EB),
          unselectedLabelColor: const Color(0xFF6D7175),
          tabs: const [
            Tab(text: 'Profile'),
            Tab(text: 'Business'),
            Tab(text: 'Bank'),
          ],
        ),
        Expanded(
          child: state.isLoading && state.profile == null
              ? const Center(
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : Form(
                  key: _formKey,
                  child: TabBarView(
                    controller: _tabController,
                    children: [
                      _buildProfileTab(),
                      _buildBusinessTab(),
                      _buildBankTab(),
                    ],
                  ),
                ),
        ),
      ],
    );
  }

  Widget _buildProfileTab() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        children: [
          TextFormField(
            controller: _storeNameController,
            decoration: const InputDecoration(
              labelText: 'Store name *',
            ),
            validator: (value) {
              if (value == null || value.trim().length < 3) {
                return 'Store name must be at least 3 characters';
              }
              return null;
            },
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: _ownerNameController,
            decoration: const InputDecoration(
              labelText: 'Owner name',
              helperText:
                  'This appears in the sidebar greeting and store profile.',
            ),
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: _descriptionController,
            maxLines: 3,
            decoration: const InputDecoration(
              labelText: 'Description',
            ),
          ),
          const SizedBox(height: 16),
          const Align(
            alignment: Alignment.centerLeft,
            child: Text(
              'Contact information',
              style: TextStyle(
                fontWeight: FontWeight.w600,
                color: Color(0xFF202223),
              ),
            ),
          ),
          const SizedBox(height: 8),
          TextFormField(
            controller: _emailController,
            decoration: const InputDecoration(
              labelText: 'Email',
            ),
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: _phoneController,
            decoration: const InputDecoration(
              labelText: 'Phone',
            ),
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: _addressController,
            decoration: const InputDecoration(
              labelText: 'Address',
            ),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: TextFormField(
                  controller: _cityController,
                  decoration: const InputDecoration(
                    labelText: 'City',
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: TextFormField(
                  controller: _stateController,
                  decoration: const InputDecoration(
                    labelText: 'State',
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: TextFormField(
                  controller: _pincodeController,
                  decoration: const InputDecoration(
                    labelText: 'Pincode',
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: TextFormField(
                  controller: _countryController,
                  decoration: const InputDecoration(
                    labelText: 'Country',
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildBusinessTab() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        children: [
          TextFormField(
            controller: _businessNameController,
            decoration: const InputDecoration(
              labelText: 'Legal business name',
            ),
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: _gstController,
            decoration: const InputDecoration(
              labelText: 'GST number',
            ),
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: _panController,
            decoration: const InputDecoration(
              labelText: 'PAN number',
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBankTab() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        children: [
          TextFormField(
            controller: _bankAccountNameController,
            decoration: const InputDecoration(
              labelText: 'Account holder name',
            ),
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: _bankNameController,
            decoration: const InputDecoration(
              labelText: 'Bank name',
            ),
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: _bankAccountNumberController,
            decoration: const InputDecoration(
              labelText: 'Account number',
            ),
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: _bankIfscController,
            decoration: const InputDecoration(
              labelText: 'IFSC code',
            ),
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: _bankUpiController,
            decoration: const InputDecoration(
              labelText: 'UPI ID',
              helperText: 'e.g. merchant@upi or merchant@paytm',
            ),
          ),
        ],
      ),
    );
  }
}

