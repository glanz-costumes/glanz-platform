import 'dart:async';
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:http/http.dart' as http;

import '../controllers/store_controller.dart';

class StoreScreen extends ConsumerStatefulWidget {
  const StoreScreen({super.key});

  @override
  ConsumerState<StoreScreen> createState() => _StoreScreenState();
}

class _StoreScreenState extends ConsumerState<StoreScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;

  // Regex patterns mirroring web-vendor validation.
  static final _phoneRegExp = RegExp(r'^(\+91[\-\s]?)?0?[6-9]\d{9}$');
  static final _pincodeRegExp = RegExp(r'^[1-9][0-9]{5}$');
  static final _gstRegExp =
      RegExp(r'^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$');
  static final _panRegExp = RegExp(r'^[A-Z]{5}[0-9]{4}[A-Z]{1}$');
  static final _ifscRegExp = RegExp(r'^[A-Z]{4}0[A-Z0-9]{6}$');
  static final _bankAccountRegExp = RegExp(r'^\d{9,18}$');
  static final _upiRegExp =
      RegExp(r'^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$');

  Timer? _pincodeDebounce;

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
    _tabController = TabController(length: 4, vsync: this);
    _pincodeController.addListener(_onPincodeChanged);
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
    _pincodeDebounce?.cancel();
    _pincodeController.removeListener(_onPincodeChanged);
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

  void _onPincodeChanged() {
    final value = _pincodeController.text.trim();
    if (value.isEmpty || !_pincodeRegExp.hasMatch(value)) {
      return;
    }

    _pincodeDebounce?.cancel();
    _pincodeDebounce = Timer(const Duration(milliseconds: 500), () {
      _lookupPincode(value);
    });
  }

  Future<void> _lookupPincode(String pincode) async {
    try {
      final uri = Uri.parse('https://api.postalpincode.in/pincode/$pincode');
      final resp = await http.get(uri).timeout(const Duration(seconds: 5));
      if (resp.statusCode != 200) return;

      final data = jsonDecode(resp.body) as List<dynamic>;
      if (data.isEmpty) return;

      final first = data[0] as Map<String, dynamic>;
      if (first['Status'] != 'Success') return;

      final offices = first['PostOffice'] as List<dynamic>?;
      if (offices == null || offices.isEmpty) return;

      final postOffice = offices[0] as Map<String, dynamic>;
      final city = postOffice['District'] as String?;
      final state = postOffice['State'] as String?;

      if (!mounted) return;
      setState(() {
        if (city != null && city.isNotEmpty) {
          _cityController.text = city;
        }
        if (state != null && state.isNotEmpty) {
          _stateController.text = state;
        }
        _countryController.text = 'India';
      });
    } catch (_) {
      // Silent fail – this is a convenience feature.
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(storeControllerProvider);
    // Ensure controllers are synced once profile loads, even if
    // the initial post-frame callback was missed (e.g. hot restart).
    if (state.profile != null && _storeNameController.text.isEmpty) {
      _syncFromState();
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.all(16),
          child: Wrap(
            spacing: 12,
            runSpacing: 8,
            crossAxisAlignment: WrapCrossAlignment.center,
            alignment: WrapAlignment.spaceBetween,
            children: [
              ConstrainedBox(
                constraints: const BoxConstraints(minWidth: 0, maxWidth: 420),
                child: const Column(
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
          Tab(text: 'Branding'),
            Tab(text: 'Business'),
            Tab(text: 'Bank'),
          ],
        ),
        Expanded(
          child: state.isLoading && state.profile == null
              ? const Center(
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : Theme(
                  data: Theme.of(context).copyWith(
                    inputDecorationTheme: const InputDecorationTheme(
                      filled: true,
                      fillColor: Colors.white,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.all(Radius.circular(10)),
                        borderSide: BorderSide(color: Color(0xFFE1E3E5)),
                      ),
                      enabledBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.all(Radius.circular(10)),
                        borderSide: BorderSide(color: Color(0xFFE1E3E5)),
                      ),
                      focusedBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.all(Radius.circular(10)),
                        borderSide: BorderSide(color: Color(0xFF2563EB)),
                      ),
                      contentPadding:
                          EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                      labelStyle: TextStyle(
                        fontSize: 13,
                        color: Color(0xFF6D7175),
                      ),
                      helperStyle: TextStyle(
                        fontSize: 11,
                        color: Color(0xFF8C9196),
                      ),
                    ),
                  ),
                  child: Form(
                    key: _formKey,
                    child: TabBarView(
                      controller: _tabController,
                      children: [
                        _buildProfileTab(),
                        _buildBrandingTab(),
                        _buildBusinessTab(),
                        _buildBankTab(),
                      ],
                    ),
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
            validator: (value) {
              final v = value?.trim() ?? '';
              if (v.isEmpty) return null;
              if (!v.contains('@')) {
                return 'Enter a valid email';
              }
              return null;
            },
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: _phoneController,
            decoration: const InputDecoration(
              labelText: 'Phone',
            ),
            validator: (value) {
              final v = value?.trim() ?? '';
              if (v.isEmpty) return null;
              if (!_phoneRegExp.hasMatch(v)) {
                return 'Invalid phone number';
              }
              return null;
            },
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
                  validator: (value) {
                    final v = value?.trim() ?? '';
                    if (v.isEmpty) return null;
                    if (!_pincodeRegExp.hasMatch(v)) {
                      return 'Invalid pincode';
                    }
                    return null;
                  },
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

  Widget _buildBrandingTab() {
    final state = ref.watch(storeControllerProvider);
    final profile = state.profile;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: const Color(0xFFE1E3E5)),
            ),
            child: Row(
              children: [
                Container(
                  width: 72,
                  height: 72,
                  decoration: BoxDecoration(
                    color: const Color(0xFFF3F4F6),
                    borderRadius: BorderRadius.circular(36),
                  ),
                  clipBehavior: Clip.antiAlias,
                  child: profile?.logoUrl != null &&
                          profile!.logoUrl!.isNotEmpty
                      ? Image.network(
                          profile.logoUrl!,
                          fit: BoxFit.cover,
                        )
                      : const Icon(
                          Icons.image_outlined,
                          size: 32,
                          color: Color(0xFF9CA3AF),
                        ),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: const [
                      Text(
                        'Store logo',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                          color: Color(0xFF202223),
                        ),
                      ),
                      SizedBox(height: 4),
                      Text(
                        'Upload your store logo to personalize your brand.',
                        style: TextStyle(
                          fontSize: 12,
                          color: Color(0xFF6D7175),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: const Color(0xFFE1E3E5)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Store banner',
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                    color: Color(0xFF202223),
                  ),
                ),
                const SizedBox(height: 8),
                Container(
                  height: 120,
                  decoration: BoxDecoration(
                    color: const Color(0xFFF3F4F6),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  clipBehavior: Clip.antiAlias,
                  child: profile?.bannerUrl != null &&
                          profile!.bannerUrl!.isNotEmpty
                      ? Image.network(
                          profile.bannerUrl!,
                          fit: BoxFit.cover,
                        )
                      : const Center(
                          child: Icon(
                            Icons.image_outlined,
                            size: 32,
                            color: Color(0xFF9CA3AF),
                          ),
                        ),
                ),
                const SizedBox(height: 8),
                const Text(
                  'Add a wide banner image to showcase your brand.',
                  style: TextStyle(
                    fontSize: 12,
                    color: Color(0xFF6D7175),
                  ),
                ),
              ],
            ),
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
            validator: (value) {
              final v = value?.trim() ?? '';
              if (v.isEmpty) return null;
              if (!_gstRegExp.hasMatch(v)) {
                return 'Invalid GST number';
              }
              return null;
            },
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: _panController,
            decoration: const InputDecoration(
              labelText: 'PAN number',
            ),
            validator: (value) {
              final v = value?.trim() ?? '';
              if (v.isEmpty) return null;
              if (!_panRegExp.hasMatch(v)) {
                return 'Invalid PAN number';
              }
              return null;
            },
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
            validator: (value) {
              final v = value?.trim() ?? '';
              if (v.isEmpty) return null;
              if (!_bankAccountRegExp.hasMatch(v)) {
                return 'Invalid account number';
              }
              return null;
            },
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: _bankIfscController,
            decoration: const InputDecoration(
              labelText: 'IFSC code',
            ),
            validator: (value) {
              final v = value?.trim() ?? '';
              if (v.isEmpty) return null;
              if (!_ifscRegExp.hasMatch(v)) {
                return 'Invalid IFSC code';
              }
              return null;
            },
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: _bankUpiController,
            decoration: const InputDecoration(
              labelText: 'UPI ID',
              helperText: 'e.g. merchant@upi or merchant@paytm',
            ),
            validator: (value) {
              final v = value?.trim() ?? '';
              if (v.isEmpty) return null;
              if (!_upiRegExp.hasMatch(v)) {
                return 'Invalid UPI ID';
              }
              return null;
            },
          ),
        ],
      ),
    );
  }
}

