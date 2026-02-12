import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';

import '../../../widgets/segmented_tab_bar.dart';
import '../controllers/products_controller.dart';
import '../models/product_models.dart';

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

/// Add product screen – mirrors web-vendor products/new page.
/// Stepper: Basics → Media → Pricing → Organization.
class AddProductScreen extends ConsumerStatefulWidget {
  const AddProductScreen({super.key});

  @override
  ConsumerState<AddProductScreen> createState() => _AddProductScreenState();
}

class _AddProductScreenState extends ConsumerState<AddProductScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;
  final _nameController = TextEditingController();
  final _shortDescController = TextEditingController();
  final _descController = TextEditingController();
  final _basePriceController = TextEditingController();
  final _comparePriceController = TextEditingController();
  final _tagsController = TextEditingController();
  final _lowStockController = TextEditingController(text: '5');

  String? _categoryId;
  List<String> _imageUrls = [];
  List<String> _gender = [];
  List<String> _ageGroup = [];
  bool _trackInventory = false;
  bool _isActive = true;
  bool _submitting = false;
  bool _uploadingImage = false;

  static const _steps = ['Basics', 'Media', 'Pricing', 'Organization'];

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: _steps.length, vsync: this);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.read(productsControllerProvider.notifier).loadCategories();
    });
  }

  @override
  void dispose() {
    _tabController.dispose();
    _nameController.dispose();
    _shortDescController.dispose();
    _descController.dispose();
    _basePriceController.dispose();
    _comparePriceController.dispose();
    _tagsController.dispose();
    _lowStockController.dispose();
    super.dispose();
  }

  void _toggleGender(String value, bool selected) {
    setState(() {
      if (selected) {
        if (!_gender.contains(value)) _gender = [..._gender, value];
      } else {
        _gender = _gender.where((x) => x != value).toList();
      }
    });
  }

  void _toggleAgeGroup(String value, bool selected) {
    setState(() {
      if (selected) {
        if (!_ageGroup.contains(value)) _ageGroup = [..._ageGroup, value];
      } else {
        _ageGroup = _ageGroup.where((x) => x != value).toList();
      }
    });
  }

  Future<void> _pickAndUploadImages() async {
    final repo = ref.read(productsRepositoryProvider);
    if (repo == null) return;
    if (_imageUrls.length >= 8) {
      _showToast(context, 'Maximum 8 images allowed', isSuccess: false);
      return;
    }
    setState(() => _uploadingImage = true);
    try {
      final picker = ImagePicker();
      final files = await picker.pickMultiImage();
      if (files.isEmpty || !mounted) return;
      for (final x in files) {
        if (_imageUrls.length >= 8) break;
        final file = File(x.path);
        final url = await repo.uploadProductImage(file);
        if (mounted) setState(() => _imageUrls = [..._imageUrls, url]);
      }
    } catch (e) {
      if (mounted) _showToast(context, 'Failed to upload image', isSuccess: false);
    } finally {
      if (mounted) setState(() => _uploadingImage = false);
    }
  }

  void _removeImage(int index) {
    setState(() => _imageUrls = [..._imageUrls]..removeAt(index));
  }

  bool _validate() {
    if (_nameController.text.trim().isEmpty) {
      _showToast(context, 'Product name is required', isSuccess: false);
      return false;
    }
    final basePrice = double.tryParse(_basePriceController.text);
    if (basePrice == null || basePrice < 0) {
      _showToast(context, 'Valid selling price is required', isSuccess: false);
      return false;
    }
    final comparePrice = double.tryParse(_comparePriceController.text);
    if (comparePrice != null && basePrice > comparePrice) {
      _showToast(context, 'Selling price cannot be more than MRP', isSuccess: false);
      return false;
    }
    if (_imageUrls.isEmpty) {
      _showToast(context, 'At least 1 product image is required', isSuccess: false);
      return false;
    }
    if (_gender.isEmpty) {
      _showToast(context, 'Please select at least one gender', isSuccess: false);
      return false;
    }
    if (_ageGroup.isEmpty) {
      _showToast(context, 'Please select at least one age group', isSuccess: false);
      return false;
    }
    return true;
  }

  Future<void> _submit() async {
    if (!_validate()) return;
    final repo = ref.read(productsRepositoryProvider);
    if (repo == null) return;

    setState(() => _submitting = true);
    try {
      final tags = _tagsController.text
          .split(',')
          .map((s) => s.trim())
          .where((s) => s.isNotEmpty)
          .toList();

      await repo.createProduct({
        'name': _nameController.text.trim(),
        'description': _descController.text.trim().isEmpty ? null : _descController.text.trim(),
        'short_description': _shortDescController.text.trim().isEmpty ? null : _shortDescController.text.trim(),
        'category_id': _categoryId?.isEmpty ?? true ? null : _categoryId,
        'base_price': double.tryParse(_basePriceController.text) ?? 0,
        'compare_at_price': double.tryParse(_comparePriceController.text),
        'primary_image_url': _imageUrls.isNotEmpty ? _imageUrls.first : null,
        'image_urls': _imageUrls.length > 1 ? _imageUrls.sublist(1) : [],
        'gender': _gender,
        'age_group': _ageGroup,
        'tags': tags,
        'track_inventory': _trackInventory,
        'low_stock_threshold': int.tryParse(_lowStockController.text) ?? 5,
        'is_active': _isActive,
        'variants': <Map<String, dynamic>>[],
      });

      if (!mounted) return;
      ref.read(productsControllerProvider.notifier)
        ..loadCategories()
        ..loadFirstPage();
      _showToast(context, 'Product created successfully');
      Navigator.of(context).pop();
    } catch (e) {
      if (mounted) _showToast(context, 'Failed to create product: $e', isSuccess: false);
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(productsControllerProvider);
    final categories = state.categories;

    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        elevation: 0,
        backgroundColor: Colors.white,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded),
          onPressed: () => Navigator.of(context).pop(),
        ),
        title: const Text(
          'Add product',
          style: TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.w600,
            color: Color(0xFF1A1F36),
          ),
        ),
      ),
      body: Column(
        children: [
          SegmentedTabBar(
            controller: _tabController,
            labels: _steps,
          ),
          Expanded(
            child: TabBarView(
              controller: _tabController,
              children: [
                SingleChildScrollView(
                  padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
                  child: _buildBasicsStep(),
                ),
                SingleChildScrollView(
                  padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
                  child: _buildMediaStep(),
                ),
                SingleChildScrollView(
                  padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
                  child: _buildPricingStep(),
                ),
                SingleChildScrollView(
                  padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
                  child: _buildOrganizationStep(categories),
                ),
              ],
            ),
          ),
          // Bottom nav: Previous | Next / Add product
          ListenableBuilder(
            listenable: _tabController,
            builder: (context, _) {
              final index = _tabController.index;
              return Container(
                padding: EdgeInsets.fromLTRB(
                  16,
                  12,
                  16,
                  12 + MediaQuery.of(context).padding.bottom,
                ),
                decoration: const BoxDecoration(
                  color: Colors.white,
                  border: Border(top: BorderSide(color: Color(0xFFE1E3E5))),
                ),
                child: Row(
                  children: [
                    if (index > 0)
                      Expanded(
                        child: OutlinedButton(
                          onPressed: () => _tabController.animateTo(index - 1),
                          style: OutlinedButton.styleFrom(
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            side: const BorderSide(color: Color(0xFFE2E8F0)),
                          ),
                          child: const Text('Previous'),
                        ),
                      ),
                    if (index > 0) const SizedBox(width: 12),
                    Expanded(
                      child: FilledButton(
                        onPressed: _submitting
                            ? null
                            : () {
                                if (index < _steps.length - 1) {
                                  _tabController.animateTo(index + 1);
                                } else {
                                  _submit();
                                }
                              },
                        style: FilledButton.styleFrom(
                          backgroundColor: const Color(0xFF2563EB),
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 14),
                        ),
                        child: _submitting
                            ? const SizedBox(
                                width: 20,
                                height: 20,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                  color: Colors.white,
                                ),
                              )
                            : Text(
                                index < _steps.length - 1
                                    ? 'Next'
                                    : 'Add product',
                              ),
                      ),
                    ),
                  ],
                ),
              );
            },
          ),
        ],
      ),
    );
  }

  Widget _buildBasicsStep() {
    return Card(
      color: Colors.white,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: const BorderSide(color: Color(0xFFE1E3E5)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Product information',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w600,
                color: Color(0xFF202223),
              ),
            ),
            const SizedBox(height: 4),
            const Text(
              'Basic details customers will see.',
              style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: _nameController,
              decoration: const InputDecoration(
                labelText: 'Product name *',
                hintText: 'e.g. Silk Saree',
                border: OutlineInputBorder(),
              ),
              textCapitalization: TextCapitalization.words,
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: _shortDescController,
              decoration: const InputDecoration(
                labelText: 'Short description',
                hintText: 'Brief product description',
                border: OutlineInputBorder(),
              ),
              maxLines: 2,
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: _descController,
              decoration: const InputDecoration(
                labelText: 'Description',
                hintText: 'Detailed product description',
                border: OutlineInputBorder(),
              ),
              maxLines: 5,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildMediaStep() {
    return Card(
      color: Colors.white,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: const BorderSide(color: Color(0xFFE1E3E5)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Product images',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w600,
                color: Color(0xFF202223),
              ),
            ),
            const SizedBox(height: 4),
            const Text(
              'First image is the main product image. Up to 8 images.',
              style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
            ),
            const SizedBox(height: 16),
            Wrap(
              spacing: 12,
              runSpacing: 12,
              children: [
                for (var i = 0; i < _imageUrls.length; i++)
                  Stack(
                    children: [
                      ClipRRect(
                        borderRadius: BorderRadius.circular(8),
                        child: Image.network(
                          _imageUrls[i],
                          width: 80,
                          height: 80,
                          fit: BoxFit.cover,
                          errorBuilder: (_, __, ___) => Container(
                            width: 80,
                            height: 80,
                            color: Colors.white,
                            child: const Icon(Icons.broken_image),
                          ),
                        ),
                      ),
                      Positioned(
                        top: 4,
                        right: 4,
                        child: GestureDetector(
                          onTap: () => _removeImage(i),
                          child: Container(
                            padding: const EdgeInsets.all(4),
                            decoration: const BoxDecoration(
                              color: Colors.black54,
                              shape: BoxShape.circle,
                            ),
                            child: const Icon(Icons.close, size: 16, color: Colors.white),
                          ),
                        ),
                      ),
                    ],
                  ),
                if (_imageUrls.length < 8)
                  GestureDetector(
                    onTap: _uploadingImage ? null : _pickAndUploadImages,
                    child: Container(
                      width: 80,
                      height: 80,
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: const Color(0xFFE2E8F0)),
                      ),
                      child: _uploadingImage
                          ? const Center(
                              child: SizedBox(
                                width: 24,
                                height: 24,
                                child: CircularProgressIndicator(strokeWidth: 2),
                              ),
                            )
                          : const Icon(Icons.add_photo_alternate, size: 32, color: Color(0xFF94A3B8)),
                    ),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildPricingStep() {
    return Card(
      color: Colors.white,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: const BorderSide(color: Color(0xFFE1E3E5)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Pricing',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w600,
                color: Color(0xFF202223),
              ),
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: _basePriceController,
              decoration: const InputDecoration(
                labelText: 'Selling price (₹) *',
                hintText: '0',
                prefixText: '₹ ',
                border: OutlineInputBorder(),
              ),
              keyboardType: const TextInputType.numberWithOptions(decimal: true),
              inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'[\d.]'))],
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: _comparePriceController,
              decoration: const InputDecoration(
                labelText: 'Compare at price / MRP (₹)',
                hintText: '0',
                prefixText: '₹ ',
                border: OutlineInputBorder(),
              ),
              keyboardType: const TextInputType.numberWithOptions(decimal: true),
              inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'[\d.]'))],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildOrganizationStep(List<CategorySummary> categories) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Card(
          color: Colors.white,
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
            side: const BorderSide(color: Color(0xFFE1E3E5)),
          ),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Status', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  value: _isActive ? 'active' : 'draft',
                  decoration: const InputDecoration(border: OutlineInputBorder()),
                  items: const [
                    DropdownMenuItem(value: 'active', child: Text('Active')),
                    DropdownMenuItem(value: 'draft', child: Text('Draft')),
                  ],
                  onChanged: (v) => setState(() => _isActive = v == 'active'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        Card(
          color: Colors.white,
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
            side: const BorderSide(color: Color(0xFFE1E3E5)),
          ),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Organization', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
                const SizedBox(height: 4),
                const Text(
                  'Category and filters for your product.',
                  style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                ),
                const SizedBox(height: 16),
                DropdownButtonFormField<String>(
                  value: _categoryId ?? '',
                  decoration: const InputDecoration(
                    labelText: 'Category',
                    border: OutlineInputBorder(),
                  ),
                  items: [
                    const DropdownMenuItem(value: '', child: Text('Select category')),
                    ...categories.map((c) => DropdownMenuItem(value: c.id, child: Text(c.name))),
                  ],
                  onChanged: (v) => setState(() => _categoryId = v?.isEmpty ?? true ? null : v),
                ),
                const SizedBox(height: 16),
                const Text('Gender *', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w500)),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 12,
                  children: ['male', 'female', 'unisex'].map((g) {
                    final checked = _gender.contains(g);
                    return FilterChip(
                      label: Text(g),
                      selected: checked,
                      onSelected: (v) => _toggleGender(g, v == true),
                    );
                  }).toList(),
                ),
                const SizedBox(height: 16),
                const Text('Age group *', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w500)),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 12,
                  children: ['child', 'teen', 'adult'].map((a) {
                    final checked = _ageGroup.contains(a);
                    return FilterChip(
                      label: Text(a),
                      selected: checked,
                      onSelected: (v) => _toggleAgeGroup(a, v == true),
                    );
                  }).toList(),
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _tagsController,
                  decoration: const InputDecoration(
                    labelText: 'Tags',
                    hintText: 'e.g. wedding, traditional, silk',
                    border: OutlineInputBorder(),
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        Card(
          color: Colors.white,
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
            side: const BorderSide(color: Color(0xFFE1E3E5)),
          ),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Inventory', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
                const SizedBox(height: 12),
                CheckboxListTile(
                  title: const Text('Track quantity'),
                  value: _trackInventory,
                  onChanged: (v) => setState(() => _trackInventory = v ?? false),
                  controlAffinity: ListTileControlAffinity.leading,
                ),
                if (_trackInventory) ...[
                  const SizedBox(height: 8),
                  TextFormField(
                    controller: _lowStockController,
                    decoration: const InputDecoration(
                      labelText: 'Low stock alert threshold',
                      border: OutlineInputBorder(),
                    ),
                    keyboardType: TextInputType.number,
                    inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                  ),
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }
}
