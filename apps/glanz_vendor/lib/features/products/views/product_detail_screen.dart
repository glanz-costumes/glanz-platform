import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';

import '../controllers/products_controller.dart';
import '../data/products_repository.dart';
import '../models/product_models.dart';

/// Product detail/edit screen – mirrors web product [id] page.
/// Same sections as web: Media, Product info, Pricing, Variants, Status, Organization, Inventory, SEO.
class ProductDetailScreen extends ConsumerStatefulWidget {
  const ProductDetailScreen({super.key, required this.productId});

  final String productId;

  @override
  ConsumerState<ProductDetailScreen> createState() => _ProductDetailScreenState();
}

class _ProductDetailScreenState extends ConsumerState<ProductDetailScreen> {
  ProductDetail? _product;
  bool _loading = true;
  String? _error;
  bool _saving = false;

  final _nameController = TextEditingController();
  final _shortDescController = TextEditingController();
  final _descController = TextEditingController();
  final _basePriceController = TextEditingController();
  final _comparePriceController = TextEditingController();
  final _lowStockController = TextEditingController();
  final _metaTitleController = TextEditingController();
  final _metaDescController = TextEditingController();
  final _tagsController = TextEditingController();

  bool _isActive = true;
  bool _trackInventory = true;
  String? _categoryId;
  List<String> _gender = [];
  List<String> _ageGroup = [];
  List<String> _productImages = [];
  bool _uploadingImage = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _nameController.dispose();
    _shortDescController.dispose();
    _descController.dispose();
    _basePriceController.dispose();
    _comparePriceController.dispose();
    _lowStockController.dispose();
    _metaTitleController.dispose();
    _metaDescController.dispose();
    _tagsController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });

    final repo = ref.read(productsRepositoryProvider);
    if (repo == null) {
      setState(() {
        _loading = false;
        _error = 'Not authenticated.';
      });
      return;
    }

    try {
      await ref.read(productsControllerProvider.notifier).loadCategories();
      final product = await repo.fetchProduct(widget.productId);
      if (mounted) {
        setState(() {
          _product = product;
          _loading = false;
          _error = product == null ? 'Product not found.' : null;
        });
        if (product != null) _syncForm(product);
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _loading = false;
          _error = e.toString();
        });
      }
    }
  }

  void _syncForm(ProductDetail p) {
    _nameController.text = p.name;
    _shortDescController.text = p.shortDescription ?? '';
    _descController.text = p.description ?? '';
    _basePriceController.text = p.basePrice.toStringAsFixed(0);
    _comparePriceController.text = p.compareAtPrice?.toStringAsFixed(0) ?? '';
    _lowStockController.text = p.lowStockThreshold.toString();
    _metaTitleController.text = p.metaTitle ?? '';
    _metaDescController.text = p.metaDescription ?? '';
    _tagsController.text = p.tags.join(', ');
    _isActive = p.isActive;
    _trackInventory = p.trackInventory;
    _categoryId = p.categoryId;
    _gender = List.from(p.gender);
    _ageGroup = List.from(p.ageGroup);
    _productImages = [
      if (p.primaryImageUrl != null) p.primaryImageUrl!,
      ...p.imageUrls,
    ];
  }

  Future<void> _save() async {
    final product = _product;
    if (product == null) return;

    final name = _nameController.text.trim();
    if (name.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Product name is required')),
      );
      return;
    }

    final basePrice = double.tryParse(_basePriceController.text);
    if (basePrice == null || basePrice < 0) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Valid selling price is required')),
      );
      return;
    }

    final comparePrice = _comparePriceController.text.isEmpty
        ? null
        : double.tryParse(_comparePriceController.text);
    if (comparePrice != null && basePrice > comparePrice) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Selling price cannot be more than MRP')),
      );
      return;
    }

    setState(() => _saving = true);

    try {
      await ref.read(productsControllerProvider.notifier).updateProduct(
            product.id,
            {
              'name': name,
              'description': _descController.text.trim().isEmpty
                  ? null
                  : _descController.text.trim(),
              'short_description':
                  _shortDescController.text.trim().isEmpty
                      ? null
                      : _shortDescController.text.trim(),
              'category_id': _categoryId,
              'base_price': basePrice,
              'compare_at_price': comparePrice,
              'primary_image_url': _productImages.isNotEmpty ? _productImages.first : null,
              'image_urls': _productImages.length > 1 ? _productImages.sublist(1) : [],
              'track_inventory': _trackInventory,
              'low_stock_threshold':
                  int.tryParse(_lowStockController.text) ?? 5,
              'is_active': _isActive,
              'meta_title':
                  _metaTitleController.text.trim().isEmpty
                      ? null
                      : _metaTitleController.text.trim(),
              'meta_description':
                  _metaDescController.text.trim().isEmpty
                      ? null
                      : _metaDescController.text.trim(),
              'gender': _gender,
              'age_group': _ageGroup,
              'tags': _tagsController.text
                  .split(',')
                  .map((t) => t.trim())
                  .where((t) => t.isNotEmpty)
                  .toList(),
            },
          );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Product saved')),
        );
        Navigator.of(context).pop(true);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed to save: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        title: Text(_product?.name ?? 'Product details'),
        backgroundColor: Colors.white,
        foregroundColor: const Color(0xFF1A1F36),
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded),
          onPressed: () => Navigator.of(context).pop(),
        ),
        actions: [
          TextButton(
            onPressed: _saving ? null : () => Navigator.of(context).pop(),
            child: const Text('Cancel'),
          ),
          const SizedBox(width: 8),
          Padding(
            padding: const EdgeInsets.only(right: 16),
            child: FilledButton(
              onPressed: _saving ? null : _save,
              style: FilledButton.styleFrom(
                backgroundColor: const Color(0xFF2563EB),
              ),
              child: _saving
                  ? const SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: Colors.white,
                      ),
                    )
                  : const Text('Save changes'),
            ),
          ),
        ],
      ),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    if (_loading) {
      return const Center(
        child: CircularProgressIndicator(
          strokeWidth: 2.5,
          color: Color(0xFF2563EB),
        ),
      );
    }

    if (_error != null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                _error!,
                style: const TextStyle(color: Color(0xFFDC2626), fontSize: 14),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 16),
              FilledButton.icon(
                onPressed: () => Navigator.of(context).pop(),
                icon: const Icon(Icons.arrow_back_rounded, size: 18),
                label: const Text('Back to products'),
              ),
            ],
          ),
        ),
      );
    }

    final product = _product!;
    final categories = ref.watch(productsControllerProvider).categories;

    return RefreshIndicator(
      onRefresh: _load,
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            _buildSection('Media', 'First image is the main product image. Up to 8 images.', [
              _buildMediaGrid(),
            ]),
            const SizedBox(height: 16),
            _buildSection(
              'Product information',
              'Basic details customers will see.',
              [
                _textField('Product name *', _nameController, required: true),
                const SizedBox(height: 12),
                _textField('Short description', _shortDescController),
                const SizedBox(height: 12),
                _textField('Description', _descController, maxLines: 4),
              ],
            ),
            const SizedBox(height: 16),
            _buildSection('Pricing', null, [
              _textField('Selling price (₹) *', _basePriceController,
                  keyboardType: TextInputType.number, required: true),
              const SizedBox(height: 12),
              _textField('Compare at price / MRP (₹)', _comparePriceController,
                  keyboardType: TextInputType.number),
              const SizedBox(height: 4),
              Text(
                'Shows customers how much they save',
                style: TextStyle(fontSize: 11, color: Colors.grey[500]),
              ),
            ]),
            const SizedBox(height: 16),
            _buildSection(
              'Variants',
              '${product.variants.length} variant(s). Edit variants coming soon.',
              product.variants.isEmpty
                  ? [
                      Text(
                        'No variants. Add variants on web for now.',
                        style: TextStyle(fontSize: 13, color: Colors.grey[600]),
                      ),
                    ]
                  :                   product.variants
                      .map((v) => Padding(
                            padding: const EdgeInsets.only(bottom: 8),
                            child: ListTile(
                              title: Text(
                                (v.size ?? v.color ?? v.name ?? 'Variant').toString(),
                                style: const TextStyle(fontSize: 14),
                              ),
                              subtitle: Text(
                                '₹${v.price.toStringAsFixed(0)} · ${v.stockQuantity} in stock',
                                style: TextStyle(fontSize: 12, color: Colors.grey[600]),
                              ),
                              tileColor: Colors.white,
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(10),
                              ),
                            ),
                          ))
                      .toList(),
            ),
            const SizedBox(height: 16),
            _buildSection('Status', null, [
              DropdownButtonFormField<bool>(
                value: _isActive,
                decoration: const InputDecoration(),
                items: const [
                  DropdownMenuItem(value: true, child: Text('Active')),
                  DropdownMenuItem(value: false, child: Text('Draft')),
                ],
                onChanged: (v) => setState(() => _isActive = v ?? true),
              ),
            ]),
            const SizedBox(height: 16),
            _buildSection(
              'Organization',
              'Category and filters for your product.',
              [
                DropdownButtonFormField<String>(
                  value: _categoryId ?? '',
                  decoration: const InputDecoration(),
                  hint: const Text('Select category'),
                  items: [
                    const DropdownMenuItem(value: '', child: Text('No category')),
                    ...categories.map((c) => DropdownMenuItem(
                          value: c.id,
                          child: Text(c.name),
                        )),
                  ],
                  onChanged: (v) =>
                      setState(() => _categoryId = (v == null || v.isEmpty) ? null : v),
                ),
                const SizedBox(height: 12),
                _chips('Gender', ['male', 'female', 'unisex'], _gender, (v) {
                  setState(() {
                    if (_gender.contains(v)) {
                      _gender.remove(v);
                    } else {
                      _gender.add(v);
                    }
                  });
                }),
                const SizedBox(height: 12),
                _chips('Age group', ['child', 'teen', 'adult'], _ageGroup, (v) {
                  setState(() {
                    if (_ageGroup.contains(v)) {
                      _ageGroup.remove(v);
                    } else {
                      _ageGroup.add(v);
                    }
                  });
                }),
                const SizedBox(height: 12),
                _textField('Tags (comma-separated)', _tagsController),
              ],
            ),
            const SizedBox(height: 16),
            _buildSection('Inventory', null, [
              SwitchListTile(
                title: const Text('Track quantity'),
                value: _trackInventory,
                onChanged: (v) => setState(() => _trackInventory = v),
                activeColor: const Color(0xFF2563EB),
              ),
              if (_trackInventory) ...[
                const SizedBox(height: 8),
                _textField('Low stock alert', _lowStockController,
                    keyboardType: TextInputType.number),
              ],
            ]),
            const SizedBox(height: 16),
            _buildSection(
              'Search engine listing',
              'Optional. Improves how your product appears in search.',
              [
                _textField('Page title', _metaTitleController),
                const SizedBox(height: 12),
                _textField('Meta description', _metaDescController),
              ],
            ),
            const SizedBox(height: 40),
          ],
        ),
      ),
    );
  }

  Widget _buildSection(String title, String? description, List<Widget> children) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.05),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: const TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w700,
              color: Color(0xFF1A1F36),
            ),
          ),
          if (description != null) ...[
            const SizedBox(height: 4),
            Text(
              description,
              style: TextStyle(fontSize: 12, color: Colors.grey[600]),
            ),
          ],
          const SizedBox(height: 16),
          ...children,
        ],
      ),
    );
  }

  Widget _textField(String label, TextEditingController controller,
      {bool required = false, int maxLines = 1, TextInputType? keyboardType}) {
    return TextField(
      controller: controller,
      maxLines: maxLines,
      keyboardType: keyboardType,
      decoration: InputDecoration(
        labelText: label,
      ),
    );
  }

  Widget _chips(String label, List<String> options, List<String> selected,
      ValueChanged<String> onTap) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: TextStyle(fontSize: 12, color: Colors.grey[600]),
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: options.map((o) {
            final isSelected = selected.contains(o);
            return FilterChip(
              label: Text(o[0].toUpperCase() + o.substring(1)),
              selected: isSelected,
              onSelected: (_) => onTap(o),
              selectedColor: const Color(0xFFEFF6FF),
              checkmarkColor: const Color(0xFF2563EB),
            );
          }).toList(),
        ),
      ],
    );
  }

  Widget _buildMediaGrid() {
    const maxImages = 8;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Wrap(
          spacing: 12,
          runSpacing: 12,
          children: [
            ..._productImages.asMap().entries.map((e) {
              final index = e.key;
              final url = e.value;
              return _buildImageTile(url, index);
            }),
            if (_productImages.length < maxImages) _buildAddPhotoTile(),
          ],
        ),
        const SizedBox(height: 8),
        Text(
          '${_productImages.length} / $maxImages · First image is primary',
          style: TextStyle(fontSize: 12, color: Colors.grey[600]),
        ),
      ],
    );
  }

  Widget _buildImageTile(String url, int index) {
    return SizedBox(
      width: 100,
      height: 100,
      child: Stack(
        fit: StackFit.expand,
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(10),
            child: Image.network(
              url,
              fit: BoxFit.cover,
              errorBuilder: (_, __, ___) => _placeholderImage(),
            ),
          ),
          if (index == 0)
            Positioned(
              top: 6,
              left: 6,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: const Color(0xFF2563EB),
                  borderRadius: BorderRadius.circular(4),
                ),
                child: const Text(
                  'Primary',
                  style: TextStyle(fontSize: 10, color: Colors.white, fontWeight: FontWeight.w600),
                ),
              ),
            ),
          Positioned(
            right: 4,
            top: 4,
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (index > 0)
                  GestureDetector(
                    onTap: () => _setPrimary(index),
                    child: Container(
                      padding: const EdgeInsets.all(4),
                      decoration: BoxDecoration(
                        color: Colors.black54,
                        borderRadius: BorderRadius.circular(4),
                      ),
                      child: const Icon(Icons.star_rounded, size: 14, color: Colors.white),
                    ),
                  ),
                if (index > 0) const SizedBox(width: 4),
                GestureDetector(
                  onTap: () => _removeImage(index),
                  child: Container(
                    padding: const EdgeInsets.all(4),
                    decoration: BoxDecoration(
                      color: Colors.black54,
                      borderRadius: BorderRadius.circular(4),
                    ),
                    child: const Icon(Icons.close_rounded, size: 14, color: Colors.white),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildAddPhotoTile() {
    return GestureDetector(
      onTap: _uploadingImage ? null : _pickAndUploadImage,
      child: Container(
        width: 100,
        height: 100,
        decoration: BoxDecoration(
          color: const Color(0xFFF8FAFC),
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: const Color(0xFFE2E8F0), style: BorderStyle.solid),
        ),
        child: _uploadingImage
            ? const Center(
                child: SizedBox(
                  width: 28,
                  height: 28,
                  child: CircularProgressIndicator(strokeWidth: 2, color: Color(0xFF2563EB)),
                ),
              )
            : const Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.add_photo_alternate_rounded, size: 32, color: Color(0xFF94A3B8)),
                  SizedBox(height: 6),
                  Text('Add photo', style: TextStyle(fontSize: 12, color: Color(0xFF64748B))),
                ],
              ),
      ),
    );
  }

  Future<void> _pickAndUploadImage() async {
    if (_uploadingImage) return;
    final picker = ImagePicker();
    final xFile = await picker.pickImage(source: ImageSource.gallery, imageQuality: 85);
    if (xFile == null || !mounted) return;

    setState(() => _uploadingImage = true);

    final repo = ref.read(productsRepositoryProvider);
    if (repo == null) {
      if (mounted) {
        setState(() => _uploadingImage = false);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Not authenticated')),
        );
      }
      return;
    }

    try {
      final file = File(xFile.path);
      final url = await repo.uploadProductImage(file);
      if (mounted) {
        setState(() {
          _productImages.add(url);
          _uploadingImage = false;
        });
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Image added')),
        );
      }
    } catch (e) {
      if (mounted) {
        setState(() => _uploadingImage = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed to upload: $e')),
        );
      }
    }
  }

  void _removeImage(int index) {
    setState(() => _productImages.removeAt(index));
  }

  void _setPrimary(int index) {
    setState(() {
      final url = _productImages.removeAt(index);
      _productImages.insert(0, url);
    });
  }

  Widget _placeholderImage() {
    return Container(
      width: 100,
      height: 100,
      decoration: BoxDecoration(
        color: const Color(0xFFF1F5F9),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Icon(Icons.image_not_supported_rounded, size: 32, color: Colors.grey[400]),
    );
  }
}
