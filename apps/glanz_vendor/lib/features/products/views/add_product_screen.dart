import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';

import '../../../widgets/segmented_tab_bar.dart';
import '../controllers/products_controller.dart';
import '../models/product_models.dart';

class _MarqueeHeader extends StatefulWidget {
  final String text;
  final TextStyle? style;

  const _MarqueeHeader({required this.text, this.style});

  @override
  State<_MarqueeHeader> createState() => _MarqueeHeaderState();
}

class _MarqueeHeaderState extends State<_MarqueeHeader>
    with SingleTickerProviderStateMixin {
  late AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 10),
    )..repeat();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    const style = TextStyle(
      fontSize: 12,
      fontWeight: FontWeight.w600,
      color: Color(0xFF202223),
    );
    return LayoutBuilder(
      builder: (context, constraints) {
        final textPainter = TextPainter(
          text: TextSpan(text: widget.text, style: widget.style ?? style),
          maxLines: 1,
          textDirection: TextDirection.ltr,
        )..layout(maxWidth: double.infinity);

        final needsMarquee = textPainter.width > constraints.maxWidth - 16;

        if (!needsMarquee) {
          return Padding(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 10),
            child: Text(widget.text, style: widget.style ?? style),
          );
        }

        final scrollWidth = textPainter.width + 32;
        final height = textPainter.height + 20; // 10 padding top + 10 bottom
        return SizedBox(
          width: constraints.maxWidth,
          height: height,
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 10),
            child: ClipRect(
              child: AnimatedBuilder(
                animation: _controller,
                builder: (context, _) {
                  final offset = _controller.value * scrollWidth;
                  return Transform.translate(
                    offset: Offset(-offset, 0),
                    child: OverflowBox(
                      alignment: Alignment.centerLeft,
                      maxWidth: double.infinity,
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(widget.text, style: widget.style ?? style),
                          const SizedBox(width: 32),
                          Text(widget.text, style: widget.style ?? style),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),
          ),
        );
      },
    );
  }
}

class _SizeChartTableCell extends StatefulWidget {
  final String value;
  final void Function(String) onChanged;

  const _SizeChartTableCell({required this.value, required this.onChanged});

  @override
  State<_SizeChartTableCell> createState() => _SizeChartTableCellState();
}

class _SizeChartTableCellState extends State<_SizeChartTableCell> {
  late TextEditingController _controller;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController(text: widget.value);
  }

  @override
  void didUpdateWidget(_SizeChartTableCell oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.value != widget.value && _controller.text != widget.value) {
      _controller.text = widget.value;
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return TextFormField(
      controller: _controller,
      decoration: const InputDecoration(
        isDense: true,
        contentPadding: EdgeInsets.symmetric(horizontal: 8, vertical: 6),
        border: OutlineInputBorder(),
      ),
      style: const TextStyle(fontSize: 12),
      onChanged: widget.onChanged,
    );
  }
}

class _VariantTextField extends StatefulWidget {
  final String value;
  final String label;
  final TextInputType? keyboardType;
  final List<TextInputFormatter>? inputFormatters;
  final void Function(String) onChanged;

  const _VariantTextField({
    required this.value,
    required this.label,
    this.keyboardType,
    this.inputFormatters,
    required this.onChanged,
  });

  @override
  State<_VariantTextField> createState() => _VariantTextFieldState();
}

class _VariantTextFieldState extends State<_VariantTextField> {
  late TextEditingController _controller;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController(text: widget.value);
  }

  @override
  void didUpdateWidget(_VariantTextField oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.value != widget.value && _controller.text != widget.value) {
      _controller.text = widget.value;
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return TextFormField(
      controller: _controller,
      decoration: InputDecoration(
        labelText: widget.label,
        isDense: true,
        border: const OutlineInputBorder(),
      ),
      keyboardType: widget.keyboardType,
      inputFormatters: widget.inputFormatters,
      onChanged: widget.onChanged,
    );
  }
}

class _VariantForm {
  final String id;
  String sku;
  String name;
  String size;
  String color;
  String style;
  String material;
  String price;
  String compareAtPrice;
  String stockQuantity;
  bool isAvailable;
  String imageUrl;

  _VariantForm({
    required this.id,
    this.sku = '',
    this.name = '',
    this.size = '',
    this.color = '',
    this.style = '',
    this.material = '',
    required this.price,
    required this.compareAtPrice,
    this.stockQuantity = '1',
    this.isAvailable = true,
    this.imageUrl = '',
  });
}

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
          child: Text(
            msg,
            style: const TextStyle(color: Colors.white, fontSize: 14),
          ),
        ),
      ),
    ),
  );
  overlay.insert(entry);
  Future.delayed(const Duration(seconds: 3), () => entry.remove());
}

/// Add product screen – mirrors web-vendor products/new page.
/// Stepper: Basics → Media → Pricing → Organization.
/// When [productId] is set, loads product and updates instead of creating.
class AddProductScreen extends ConsumerStatefulWidget {
  const AddProductScreen({super.key, this.productId});

  final String? productId;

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
  final _metaTitleController = TextEditingController();
  final _metaDescController = TextEditingController();
  final _sizeChartGuidelinesController = TextEditingController();
  final _variantColorsController = TextEditingController();
  final _variantSizesController = TextEditingController();
  final _materialController = TextEditingController();
  final _styleController = TextEditingController();

  String? _categoryId;
  List<String> _imageUrls = [];
  String _sizeChartUrl = '';
  List<Map<String, String>> _sizeChartColumns = [];
  List<Map<String, dynamic>> _sizeChartRows = [];
  String? _selectedSizeChartTemplateId;
  List<String> _gender = [];
  List<String> _ageGroup = [];
  bool _trackInventory = false;
  bool _isActive = true;
  bool _submitting = false;
  bool _uploadingImage = false;
  bool _uploadingSizeChart = false;
  String? _uploadingVariantId;
  bool _hasVariants = false;
  List<_VariantForm> _variants = [];
  int _variantIdCounter = 0;
  bool _loading = false;
  String? _loadError;
  List<String> _existingVariantIds = [];
  String _listingMode = 'single';
  List<Map<String, dynamic>> _colors = []; // [{name: '', images: []}]
  List<String> _definedSizes = [];
  bool _uploadingColorImage = false;
  int? _uploadingColorIndex;

  static const _steps = ['Basics', 'Media & size', 'Pricing & variants', 'SEO'];

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: _steps.length, vsync: this);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.read(productsControllerProvider.notifier).loadCategories();
      final id = widget.productId;
      if (id != null && id.isNotEmpty) _loadProduct(id);
    });
  }

  Future<void> _loadProduct(String productId) async {
    setState(() {
      _loading = true;
      _loadError = null;
    });
    final repo = ref.read(productsRepositoryProvider);
    if (repo == null) {
      setState(() {
        _loading = false;
        _loadError = 'Not authenticated.';
      });
      return;
    }
    try {
      await ref.read(productsControllerProvider.notifier).loadCategories();
      final product = await repo.fetchProduct(productId);
      if (!mounted) return;
      if (product == null) {
        setState(() {
          _loading = false;
          _loadError = 'Product not found.';
        });
        return;
      }
      _syncFormFromProduct(product);
      setState(() {
        _loading = false;
        _loadError = null;
      });
    } catch (e) {
      if (mounted) {
        setState(() {
          _loading = false;
          _loadError = e.toString();
        });
      }
    }
  }

  void _syncFormFromProduct(ProductDetail p) {
    _nameController.text = p.name;
    _shortDescController.text = p.shortDescription ?? '';
    _descController.text = p.description ?? '';
    _basePriceController.text = p.basePrice.toStringAsFixed(0);
    _comparePriceController.text = p.compareAtPrice?.toStringAsFixed(0) ?? '';
    _lowStockController.text = p.lowStockThreshold.toString();
    _metaTitleController.text = p.metaTitle ?? '';
    _metaDescController.text = p.metaDescription ?? '';
    _tagsController.text = p.tags.join(', ');
    _sizeChartGuidelinesController.text = p.sizeChartGuidelines ?? '';
    _categoryId = p.categoryId;
    _gender = List.from(p.gender);
    _ageGroup = List.from(p.ageGroup);
    _trackInventory = p.trackInventory;
    _isActive = p.isActive;
    _imageUrls = [
      if (p.primaryImageUrl != null) p.primaryImageUrl!,
      ...p.imageUrls,
    ];
    _sizeChartUrl = p.sizeChartUrl ?? '';
    _sizeChartColumns = (p.sizeChartColumns ?? [])
        .map((m) => Map<String, String>.from(m))
        .toList();
    _sizeChartRows = (p.sizeChartTable ?? [])
        .map((m) => Map<String, dynamic>.from(m))
        .toList();
    _materialController.text = p.material ?? '';
    _styleController.text = p.style ?? '';
    _listingMode = p.listingMode;
    _colors = p.colors
        .map(
          (c) => <String, dynamic>{
            'name': c['name']?.toString() ?? '',
            'images': List<String>.from(c['images'] as List? ?? []),
          },
        )
        .toList();
    _definedSizes = List<String>.from(p.sizes);
    _hasVariants = p.variants.isNotEmpty;
    _variantIdCounter = p.variants.length;
    _existingVariantIds = p.variants.map((v) => v.id).toList();
    _variants = p.variants.map((v) {
      return _VariantForm(
        id: v.id,
        sku: v.sku ?? '',
        name: v.name ?? '',
        size: v.size ?? '',
        color: v.color ?? '',
        style: v.style ?? '',
        material: v.material ?? '',
        price: v.price.toStringAsFixed(0),
        compareAtPrice: v.compareAtPrice?.toStringAsFixed(0) ?? '',
        stockQuantity: v.stockQuantity.toString(),
        isAvailable: v.isAvailable,
        imageUrl: v.imageUrl ?? '',
      );
    }).toList();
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
    _metaTitleController.dispose();
    _metaDescController.dispose();
    _sizeChartGuidelinesController.dispose();
    _variantColorsController.dispose();
    _variantSizesController.dispose();
    _materialController.dispose();
    _styleController.dispose();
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
      if (mounted)
        _showToast(context, 'Failed to upload image', isSuccess: false);
    } finally {
      if (mounted) setState(() => _uploadingImage = false);
    }
  }

  void _removeImage(int index) {
    setState(() => _imageUrls = [..._imageUrls]..removeAt(index));
  }

  Future<void> _pickAndUploadVariantImage(String variantId) async {
    final repo = ref.read(productsRepositoryProvider);
    if (repo == null) return;
    setState(() => _uploadingVariantId = variantId);
    try {
      final picker = ImagePicker();
      final x = await picker.pickImage(source: ImageSource.gallery);
      if (x == null || !mounted) return;
      final file = File(x.path);
      final url = await repo.uploadProductImage(file);
      if (mounted) _updateVariant(variantId, 'imageUrl', url);
    } catch (e) {
      if (mounted)
        _showToast(context, 'Failed to upload variant image', isSuccess: false);
    } finally {
      if (mounted) setState(() => _uploadingVariantId = null);
    }
  }

  void _removeVariantImage(String variantId) {
    _updateVariant(variantId, 'imageUrl', '');
  }

  void _setPrimaryImage(int index) {
    if (index <= 0 || index >= _imageUrls.length) return;
    setState(() {
      final img = _imageUrls[index];
      _imageUrls = [..._imageUrls]
        ..removeAt(index)
        ..insert(0, img);
    });
  }

  Future<void> _pickAndUploadSizeChart() async {
    final repo = ref.read(productsRepositoryProvider);
    if (repo == null) return;
    setState(() => _uploadingSizeChart = true);
    try {
      final picker = ImagePicker();
      final x = await picker.pickImage(source: ImageSource.gallery);
      if (x == null || !mounted) return;
      final file = File(x.path);
      final url = await repo.uploadProductImage(file);
      if (mounted) setState(() => _sizeChartUrl = url);
    } catch (e) {
      if (mounted)
        _showToast(context, 'Failed to upload size chart', isSuccess: false);
    } finally {
      if (mounted) setState(() => _uploadingSizeChart = false);
    }
  }

  void _addVariant() {
    setState(() {
      _hasVariants = true;
      _variants = [
        ..._variants,
        _VariantForm(
          id: 'v_${++_variantIdCounter}',
          price: _basePriceController.text,
          compareAtPrice: _comparePriceController.text,
        ),
      ];
    });
  }

  void _removeVariant(String id) {
    setState(() => _variants = _variants.where((v) => v.id != id).toList());
  }

  void _updateVariant(String id, String field, dynamic value) {
    setState(() {
      final idx = _variants.indexWhere((v) => v.id == id);
      if (idx < 0) return;
      final v = _variants[idx];
      switch (field) {
        case 'size':
          v.size = value as String;
          break;
        case 'color':
          v.color = value as String;
          break;
        case 'style':
          v.style = value as String;
          break;
        case 'material':
          v.material = value as String;
          break;
        case 'price':
          v.price = value as String;
          break;
        case 'compareAtPrice':
          v.compareAtPrice = value as String;
          break;
        case 'stockQuantity':
          v.stockQuantity = value as String;
          break;
        case 'sku':
          v.sku = value as String;
          break;
        case 'isAvailable':
          v.isAvailable = value as bool;
          break;
        case 'imageUrl':
          v.imageUrl = value as String;
          break;
      }
      _variants = [..._variants];
    });
  }

  void _generateVariantsFromMatrix() {
    // Prefer defined colors/sizes over text inputs
    final colors = _colors
        .map((c) => (c['name'] as String? ?? '').trim())
        .where((s) => s.isNotEmpty)
        .toList();
    if (colors.isEmpty) {
      // Fallback to text input if no colors defined
      colors.addAll(
        _variantColorsController.text
            .split(',')
            .map((s) => s.trim())
            .where((s) => s.isNotEmpty),
      );
    }
    final sizes = _definedSizes.isNotEmpty
        ? _definedSizes.where((s) => s.trim().isNotEmpty).toList()
        : _variantSizesController.text
              .split(',')
              .map((s) => s.trim())
              .where((s) => s.isNotEmpty)
              .toList();
    if (colors.isEmpty && sizes.isEmpty) {
      _showToast(
        context,
        'Add at least one color or one size to generate variants',
        isSuccess: false,
      );
      return;
    }
    setState(() {
      _hasVariants = true;
      final base = colors.isEmpty ? [''] : colors;
      final sizeList = sizes.isEmpty ? [''] : sizes;
      final existing = _variants
          .map((v) => '${v.color.toLowerCase()}|${v.size.toLowerCase()}')
          .toSet();
      int created = 0;
      for (final color in base) {
        for (final size in sizeList) {
          final key = '${color.toLowerCase()}|${size.toLowerCase()}';
          if (existing.contains(key)) continue;
          existing.add(key);
          _variants = [
            ..._variants,
            _VariantForm(
              id: 'v_${++_variantIdCounter}',
              color: color,
              size: size,
              price: _basePriceController.text,
              compareAtPrice: _comparePriceController.text,
              stockQuantity: '1',
            ),
          ];
          created++;
        }
      }
      if (created > 0) {
        _showToast(context, 'Generated $created new variant(s)');
      } else {
        _showToast(
          context,
          'All variants already exist for the selected colors/sizes',
          isSuccess: false,
        );
      }
    });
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
      _showToast(
        context,
        'Selling price cannot be more than MRP',
        isSuccess: false,
      );
      return false;
    }
    if (_imageUrls.isEmpty) {
      _showToast(
        context,
        'At least 1 product image is required',
        isSuccess: false,
      );
      return false;
    }
    if (_gender.isEmpty) {
      _showToast(
        context,
        'Please select at least one gender',
        isSuccess: false,
      );
      return false;
    }
    if (_ageGroup.isEmpty) {
      _showToast(
        context,
        'Please select at least one age group',
        isSuccess: false,
      );
      return false;
    }
    if (_hasVariants && _variants.isNotEmpty) {
      for (var i = 0; i < _variants.length; i++) {
        final v = _variants[i];
        if (v.size.isEmpty &&
            v.color.isEmpty &&
            v.material.isEmpty &&
            v.style.isEmpty) {
          _showToast(
            context,
            'Variant ${i + 1}: At least one of Size, Color, Material, or Style is required',
            isSuccess: false,
          );
          return false;
        }
        final stock = int.tryParse(v.stockQuantity);
        if (stock == null || stock < 0) {
          _showToast(
            context,
            'Variant ${i + 1}: Stock quantity is required',
            isSuccess: false,
          );
          return false;
        }
        final price = double.tryParse(v.price);
        if (price == null || price < 0) {
          _showToast(
            context,
            'Variant ${i + 1}: Selling price is required',
            isSuccess: false,
          );
          return false;
        }
        final mrp = double.tryParse(v.compareAtPrice);
        if (mrp == null || mrp < 0) {
          _showToast(
            context,
            'Variant ${i + 1}: MRP price is required',
            isSuccess: false,
          );
          return false;
        }
        if (price > mrp) {
          _showToast(
            context,
            'Variant ${i + 1}: Selling price cannot be more than MRP',
            isSuccess: false,
          );
          return false;
        }
      }
    }
    return true;
  }

  Future<void> _submit() async {
    if (!_validate()) return;
    final repo = ref.read(productsRepositoryProvider);
    if (repo == null) return;

    setState(() => _submitting = true);
    final productId = widget.productId;
    final isUpdate = productId != null && productId.isNotEmpty;
    try {
      final tags = _tagsController.text
          .split(',')
          .map((s) => s.trim())
          .where((s) => s.isNotEmpty)
          .toList();

      final variantMaps = _hasVariants && _variants.isNotEmpty
          ? _variants
                .map(
                  (v) => {
                    'sku': v.sku.isEmpty ? null : v.sku,
                    'name': v.name.isEmpty ? null : v.name,
                    'size': v.size.isEmpty ? null : v.size,
                    'color': v.color.isEmpty ? null : v.color,
                    'style': v.style.isEmpty ? null : v.style,
                    'material': v.material.isEmpty ? null : v.material,
                    'price':
                        double.tryParse(v.price) ??
                        double.tryParse(_basePriceController.text) ??
                        0,
                    'compare_at_price': double.tryParse(v.compareAtPrice),
                    'stock_quantity': int.tryParse(v.stockQuantity) ?? 0,
                    'is_available': v.isAvailable,
                    'image_url': v.imageUrl.isEmpty ? null : v.imageUrl,
                  },
                )
                .toList()
          : <Map<String, dynamic>>[];

      if (isUpdate) {
        await repo.updateProduct(productId, {
          'name': _nameController.text.trim(),
          'description': _descController.text.trim().isEmpty
              ? null
              : _descController.text.trim(),
          'short_description': _shortDescController.text.trim().isEmpty
              ? null
              : _shortDescController.text.trim(),
          'category_id': _categoryId?.isEmpty ?? true ? null : _categoryId,
          'base_price': double.tryParse(_basePriceController.text) ?? 0,
          'compare_at_price': double.tryParse(_comparePriceController.text),
          'primary_image_url': _imageUrls.isNotEmpty ? _imageUrls.first : null,
          'image_urls': _imageUrls.length > 1 ? _imageUrls.sublist(1) : [],
          'size_chart_url': _sizeChartUrl.isEmpty ? null : _sizeChartUrl,
          'size_chart_table': _sizeChartRows.isEmpty ? null : _sizeChartRows,
          'size_chart_columns': _sizeChartColumns.isEmpty
              ? null
              : _sizeChartColumns,
          'size_chart_guidelines':
              _sizeChartGuidelinesController.text.trim().isEmpty
              ? null
              : _sizeChartGuidelinesController.text.trim(),
          'gender': _gender,
          'age_group': _ageGroup,
          'tags': tags,
          'track_inventory': _trackInventory,
          'low_stock_threshold': int.tryParse(_lowStockController.text) ?? 5,
          'is_active': _isActive,
          'meta_title': _metaTitleController.text.trim().isEmpty
              ? null
              : _metaTitleController.text.trim(),
          'meta_description': _metaDescController.text.trim().isEmpty
              ? null
              : _metaDescController.text.trim(),
          'listing_mode': _listingMode,
          'material': _materialController.text.trim().isEmpty
              ? null
              : _materialController.text.trim(),
          'style': _styleController.text.trim().isEmpty
              ? null
              : _styleController.text.trim(),
          'colors': _colors
              .where((c) => (c['name'] as String? ?? '').isNotEmpty)
              .map(
                (c) => {
                  'name': (c['name'] as String).trim(),
                  'images': c['images'],
                },
              )
              .toList(),
          'sizes': _definedSizes
              .where((s) => s.trim().isNotEmpty)
              .map((s) => {'name': s.trim()})
              .toList(),
        });
        for (final vid in _existingVariantIds) {
          await repo.deleteVariant(productId, vid);
        }
        for (final v in variantMaps) {
          await repo.addVariant(productId, v);
        }
        if (!mounted) return;
        ref
            .read(productsControllerProvider.notifier)
            .load(page: ref.read(productsControllerProvider).page);
        _showToast(context, 'Product updated successfully');
      } else {
        await repo.createProduct({
          'name': _nameController.text.trim(),
          'description': _descController.text.trim().isEmpty
              ? null
              : _descController.text.trim(),
          'short_description': _shortDescController.text.trim().isEmpty
              ? null
              : _shortDescController.text.trim(),
          'category_id': _categoryId?.isEmpty ?? true ? null : _categoryId,
          'base_price': double.tryParse(_basePriceController.text) ?? 0,
          'compare_at_price': double.tryParse(_comparePriceController.text),
          'primary_image_url': _imageUrls.isNotEmpty ? _imageUrls.first : null,
          'image_urls': _imageUrls.length > 1 ? _imageUrls.sublist(1) : [],
          'size_chart_url': _sizeChartUrl.isEmpty ? null : _sizeChartUrl,
          'size_chart_table': _sizeChartRows.isEmpty ? null : _sizeChartRows,
          'size_chart_columns': _sizeChartColumns.isEmpty
              ? null
              : _sizeChartColumns,
          'size_chart_guidelines':
              _sizeChartGuidelinesController.text.trim().isEmpty
              ? null
              : _sizeChartGuidelinesController.text.trim(),
          'gender': _gender,
          'age_group': _ageGroup,
          'tags': tags,
          'track_inventory': _trackInventory,
          'low_stock_threshold': int.tryParse(_lowStockController.text) ?? 5,
          'is_active': _isActive,
          'meta_title': _metaTitleController.text.trim().isEmpty
              ? null
              : _metaTitleController.text.trim(),
          'meta_description': _metaDescController.text.trim().isEmpty
              ? null
              : _metaDescController.text.trim(),
          'listing_mode': _listingMode,
          'material': _materialController.text.trim().isEmpty
              ? null
              : _materialController.text.trim(),
          'style': _styleController.text.trim().isEmpty
              ? null
              : _styleController.text.trim(),
          'colors': _colors
              .where((c) => (c['name'] as String? ?? '').isNotEmpty)
              .map(
                (c) => {
                  'name': (c['name'] as String).trim(),
                  'images': c['images'],
                },
              )
              .toList(),
          'sizes': _definedSizes
              .where((s) => s.trim().isNotEmpty)
              .map((s) => {'name': s.trim()})
              .toList(),
          'variants': variantMaps,
        });
        if (!mounted) return;
        ref.read(productsControllerProvider.notifier)
          ..loadCategories()
          ..loadFirstPage();
        _showToast(context, 'Product created successfully');
      }
      Navigator.of(context).pop(true);
    } catch (e) {
      if (mounted)
        _showToast(
          context,
          'Failed to ${isUpdate ? 'update' : 'create'} product: $e',
          isSuccess: false,
        );
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(productsControllerProvider);
    final categories = state.categories;
    final isEdit = widget.productId != null;

    if (_loading) {
      return Scaffold(
        backgroundColor: Colors.white,
        appBar: AppBar(
          elevation: 0,
          backgroundColor: Colors.white,
          leading: IconButton(
            icon: const Icon(Icons.arrow_back_rounded),
            onPressed: () => Navigator.of(context).pop(),
          ),
          title: Text(
            isEdit ? 'Edit product' : 'Add product',
            style: const TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w600,
              color: Color(0xFF1A1F36),
            ),
          ),
        ),
        body: const Center(
          child: CircularProgressIndicator(
            strokeWidth: 2.5,
            color: Color(0xFF2563EB),
          ),
        ),
      );
    }

    if (_loadError != null) {
      return Scaffold(
        backgroundColor: Colors.white,
        appBar: AppBar(
          elevation: 0,
          backgroundColor: Colors.white,
          leading: IconButton(
            icon: const Icon(Icons.arrow_back_rounded),
            onPressed: () => Navigator.of(context).pop(),
          ),
          title: Text(
            isEdit ? 'Edit product' : 'Add product',
            style: const TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w600,
              color: Color(0xFF1A1F36),
            ),
          ),
        ),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  _loadError!,
                  style: const TextStyle(
                    color: Color(0xFFDC2626),
                    fontSize: 14,
                  ),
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
        ),
      );
    }

    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        elevation: 0,
        backgroundColor: Colors.white,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded),
          onPressed: () => Navigator.of(context).pop(),
        ),
        title: Text(
          isEdit ? 'Edit product' : 'Add product',
          style: const TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.w600,
            color: Color(0xFF1A1F36),
          ),
        ),
      ),
      body: Column(
        children: [
          SegmentedTabBar(controller: _tabController, labels: _steps),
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
                  child: _buildSEOStep(categories),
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
                                    : (isEdit ? 'Save changes' : 'Add product'),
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
                const SizedBox(height: 20),
                const Divider(color: Color(0xFFE1E3E5)),
                const SizedBox(height: 16),
                // Material & Style fields
                Row(
                  children: [
                    Expanded(
                      child: TextFormField(
                        controller: _materialController,
                        decoration: const InputDecoration(
                          labelText: 'Material',
                          hintText: 'e.g. Silk, Cotton',
                          border: OutlineInputBorder(),
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: TextFormField(
                        controller: _styleController,
                        decoration: const InputDecoration(
                          labelText: 'Style',
                          hintText: 'e.g. Traditional, Slim Fit',
                          border: OutlineInputBorder(),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                // Listing Mode dropdown
                const Text(
                  'Listing Mode',
                  style: TextStyle(fontSize: 14, fontWeight: FontWeight.w500),
                ),
                const SizedBox(height: 8),
                DropdownButtonFormField<String>(
                  value: _listingMode,
                  decoration: const InputDecoration(
                    border: OutlineInputBorder(),
                  ),
                  items: const [
                    DropdownMenuItem(
                      value: 'single',
                      child: Text('Single Listing (Standard)'),
                    ),
                    DropdownMenuItem(
                      value: 'split_by_color',
                      child: Text('Split by Color'),
                    ),
                  ],
                  onChanged: (v) =>
                      setState(() => _listingMode = v ?? 'single'),
                ),
                const SizedBox(height: 4),
                const Text(
                  '"Split by Color" shows each color variant as a separate item in the store catalog.',
                  style: TextStyle(fontSize: 11, color: Color(0xFF64748B)),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildMediaStep() {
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
                const Text(
                  'Media',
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
                          if (i == 0)
                            Positioned(
                              top: 4,
                              left: 4,
                              child: Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 6,
                                  vertical: 2,
                                ),
                                decoration: BoxDecoration(
                                  color: const Color(0xFF22C55E),
                                  borderRadius: BorderRadius.circular(4),
                                ),
                                child: const Text(
                                  'Primary',
                                  style: TextStyle(
                                    fontSize: 10,
                                    color: Colors.white,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                            ),
                          Positioned(
                            top: 4,
                            right: 4,
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                if (i > 0)
                                  GestureDetector(
                                    onTap: () => _setPrimaryImage(i),
                                    child: Container(
                                      margin: const EdgeInsets.only(right: 4),
                                      padding: const EdgeInsets.all(4),
                                      decoration: const BoxDecoration(
                                        color: Colors.black54,
                                        shape: BoxShape.circle,
                                      ),
                                      child: const Icon(
                                        Icons.star,
                                        size: 14,
                                        color: Colors.white,
                                      ),
                                    ),
                                  ),
                                GestureDetector(
                                  onTap: () => _removeImage(i),
                                  child: Container(
                                    padding: const EdgeInsets.all(4),
                                    decoration: const BoxDecoration(
                                      color: Colors.black54,
                                      shape: BoxShape.circle,
                                    ),
                                    child: const Icon(
                                      Icons.close,
                                      size: 16,
                                      color: Colors.white,
                                    ),
                                  ),
                                ),
                              ],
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
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                    ),
                                  ),
                                )
                              : const Icon(
                                  Icons.add_photo_alternate,
                                  size: 32,
                                  color: Color(0xFF94A3B8),
                                ),
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 8),
                Text(
                  '${_imageUrls.length} / 8 images · Tap star to set primary',
                  style: const TextStyle(
                    fontSize: 11,
                    color: Color(0xFF64748B),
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
                const Text(
                  'Size chart',
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                    color: Color(0xFF64748B),
                  ),
                ),
                const SizedBox(height: 2),
                const Text(
                  'Optional. Add a size guide image.',
                  style: TextStyle(fontSize: 11, color: Color(0xFF64748B)),
                ),
                const SizedBox(height: 12),
                if (_sizeChartUrl.isNotEmpty)
                  Stack(
                    children: [
                      ClipRRect(
                        borderRadius: BorderRadius.circular(8),
                        child: Image.network(
                          _sizeChartUrl,
                          width: 120,
                          height: 120,
                          fit: BoxFit.cover,
                          errorBuilder: (_, __, ___) => Container(
                            width: 120,
                            height: 120,
                            color: Colors.white,
                            child: const Icon(Icons.broken_image),
                          ),
                        ),
                      ),
                      Positioned(
                        top: 4,
                        right: 4,
                        child: GestureDetector(
                          onTap: () => setState(() => _sizeChartUrl = ''),
                          child: Container(
                            padding: const EdgeInsets.all(4),
                            decoration: const BoxDecoration(
                              color: Colors.black54,
                              shape: BoxShape.circle,
                            ),
                            child: const Icon(
                              Icons.close,
                              size: 16,
                              color: Colors.white,
                            ),
                          ),
                        ),
                      ),
                    ],
                  )
                else
                  GestureDetector(
                    onTap: _uploadingSizeChart ? null : _pickAndUploadSizeChart,
                    child: Container(
                      width: 120,
                      height: 120,
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: const Color(0xFFE2E8F0)),
                      ),
                      child: _uploadingSizeChart
                          ? const Center(
                              child: SizedBox(
                                width: 24,
                                height: 24,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                ),
                              ),
                            )
                          : const Center(
                              child: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Icon(
                                    Icons.straighten,
                                    size: 32,
                                    color: Color(0xFF94A3B8),
                                  ),
                                  SizedBox(height: 4),
                                  Text(
                                    'Upload image',
                                    style: TextStyle(
                                      fontSize: 11,
                                      color: Color(0xFF64748B),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                    ),
                  ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        // ── Color-specific Gallery ──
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
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Color-specific Gallery',
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w600,
                              color: Color(0xFF202223),
                            ),
                          ),
                          SizedBox(height: 4),
                          Text(
                            'Add colors and upload up to 5 images per color.',
                            style: TextStyle(
                              fontSize: 12,
                              color: Color(0xFF64748B),
                            ),
                          ),
                        ],
                      ),
                    ),
                    OutlinedButton.icon(
                      onPressed: () {
                        setState(() {
                          _colors = [
                            ..._colors,
                            <String, dynamic>{'name': '', 'images': <String>[]},
                          ];
                        });
                      },
                      icon: const Icon(Icons.add, size: 16),
                      label: const Text('Add Color'),
                      style: OutlinedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 8,
                        ),
                        textStyle: const TextStyle(fontSize: 12),
                        side: const BorderSide(color: Color(0xFFE2E8F0)),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                if (_colors.isEmpty)
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.symmetric(vertical: 24),
                    decoration: BoxDecoration(
                      border: Border.all(
                        color: const Color(0xFFE2E8F0),
                        style: BorderStyle.solid,
                      ),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: const Text(
                      'Add at least one color to upload specific images.',
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 12, color: Color(0xFF94A3B8)),
                    ),
                  ),
                for (var ci = 0; ci < _colors.length; ci++) ...[
                  Container(
                    margin: const EdgeInsets.only(bottom: 12),
                    decoration: BoxDecoration(
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 8,
                          ),
                          decoration: const BoxDecoration(
                            color: Color(0xFFF8FAFC),
                            borderRadius: BorderRadius.vertical(
                              top: Radius.circular(10),
                            ),
                          ),
                          child: Row(
                            children: [
                              Expanded(
                                child: TextFormField(
                                  initialValue:
                                      _colors[ci]['name'] as String? ?? '',
                                  decoration: const InputDecoration(
                                    hintText: 'e.g. Royal Blue',
                                    isDense: true,
                                    contentPadding: EdgeInsets.symmetric(
                                      horizontal: 10,
                                      vertical: 8,
                                    ),
                                    border: OutlineInputBorder(),
                                  ),
                                  style: const TextStyle(fontSize: 13),
                                  onChanged: (val) {
                                    final newColors =
                                        List<Map<String, dynamic>>.from(
                                          _colors,
                                        );
                                    newColors[ci] = Map<String, dynamic>.from(
                                      newColors[ci],
                                    );
                                    newColors[ci]['name'] = val;
                                    setState(() => _colors = newColors);
                                  },
                                ),
                              ),
                              const SizedBox(width: 8),
                              TextButton(
                                onPressed: () {
                                  setState(() {
                                    _colors = List<Map<String, dynamic>>.from(
                                      _colors,
                                    )..removeAt(ci);
                                  });
                                },
                                style: TextButton.styleFrom(
                                  foregroundColor: const Color(0xFFDC2626),
                                ),
                                child: const Text(
                                  'Remove',
                                  style: TextStyle(fontSize: 12),
                                ),
                              ),
                            ],
                          ),
                        ),
                        Padding(
                          padding: const EdgeInsets.all(12),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'Gallery (Max 5 images)',
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w500,
                                  color: Color(0xFF64748B),
                                ),
                              ),
                              const SizedBox(height: 8),
                              Wrap(
                                spacing: 8,
                                runSpacing: 8,
                                children: [
                                  for (
                                    var ii = 0;
                                    ii <
                                        ((_colors[ci]['images'] as List?)
                                                ?.length ??
                                            0);
                                    ii++
                                  )
                                    Stack(
                                      children: [
                                        ClipRRect(
                                          borderRadius: BorderRadius.circular(
                                            6,
                                          ),
                                          child: Image.network(
                                            (_colors[ci]['images'] as List)[ii]
                                                as String,
                                            width: 64,
                                            height: 64,
                                            fit: BoxFit.cover,
                                            errorBuilder: (_, __, ___) =>
                                                Container(
                                                  width: 64,
                                                  height: 64,
                                                  color: const Color(
                                                    0xFFF1F5F9,
                                                  ),
                                                  child: const Icon(
                                                    Icons.broken_image,
                                                    size: 20,
                                                  ),
                                                ),
                                          ),
                                        ),
                                        Positioned(
                                          top: 2,
                                          right: 2,
                                          child: GestureDetector(
                                            onTap: () {
                                              final newColors =
                                                  List<
                                                    Map<String, dynamic>
                                                  >.from(_colors);
                                              newColors[ci] =
                                                  Map<String, dynamic>.from(
                                                    newColors[ci],
                                                  );
                                              final imgs = List<String>.from(
                                                newColors[ci]['images'] as List,
                                              )..removeAt(ii);
                                              newColors[ci]['images'] = imgs;
                                              setState(
                                                () => _colors = newColors,
                                              );
                                            },
                                            child: Container(
                                              padding: const EdgeInsets.all(3),
                                              decoration: const BoxDecoration(
                                                color: Colors.black54,
                                                shape: BoxShape.circle,
                                              ),
                                              child: const Icon(
                                                Icons.close,
                                                size: 12,
                                                color: Colors.white,
                                              ),
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                  if (((_colors[ci]['images'] as List?)
                                              ?.length ??
                                          0) <
                                      5)
                                    GestureDetector(
                                      onTap:
                                          (_uploadingColorImage &&
                                              _uploadingColorIndex == ci)
                                          ? null
                                          : () => _pickAndUploadColorImage(ci),
                                      child: Container(
                                        width: 64,
                                        height: 64,
                                        decoration: BoxDecoration(
                                          borderRadius: BorderRadius.circular(
                                            6,
                                          ),
                                          border: Border.all(
                                            color: const Color(0xFFE2E8F0),
                                          ),
                                        ),
                                        child:
                                            (_uploadingColorImage &&
                                                _uploadingColorIndex == ci)
                                            ? const Center(
                                                child: SizedBox(
                                                  width: 20,
                                                  height: 20,
                                                  child:
                                                      CircularProgressIndicator(
                                                        strokeWidth: 2,
                                                      ),
                                                ),
                                              )
                                            : const Icon(
                                                Icons.add_photo_alternate,
                                                size: 24,
                                                color: Color(0xFF94A3B8),
                                              ),
                                      ),
                                    ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        // ── Defined Sizes ──
        Card(
          color: Colors.white,
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
            side: const BorderSide(color: Color(0xFFE1E3E5)),
          ),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: _buildDefinedSizesSection(),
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
            child: _buildSizeChartTableSection(),
          ),
        ),
      ],
    );
  }

  Future<void> _pickAndUploadColorImage(int colorIndex) async {
    final repo = ref.read(productsRepositoryProvider);
    if (repo == null) return;
    final images = _colors[colorIndex]['images'] as List? ?? [];
    if (images.length >= 5) {
      _showToast(context, 'Maximum 5 images per color', isSuccess: false);
      return;
    }
    setState(() {
      _uploadingColorImage = true;
      _uploadingColorIndex = colorIndex;
    });
    try {
      final picker = ImagePicker();
      final files = await picker.pickMultiImage();
      if (files.isEmpty || !mounted) return;
      final newColors = List<Map<String, dynamic>>.from(_colors);
      newColors[colorIndex] = Map<String, dynamic>.from(newColors[colorIndex]);
      final imgs = List<String>.from(
        newColors[colorIndex]['images'] as List? ?? [],
      );
      for (final x in files) {
        if (imgs.length >= 5) break;
        final file = File(x.path);
        final url = await repo.uploadProductImage(file);
        imgs.add(url);
      }
      newColors[colorIndex]['images'] = imgs;
      if (mounted) setState(() => _colors = newColors);
    } catch (e) {
      if (mounted)
        _showToast(context, 'Failed to upload color image', isSuccess: false);
    } finally {
      if (mounted)
        setState(() {
          _uploadingColorImage = false;
          _uploadingColorIndex = null;
        });
    }
  }

  Widget _buildDefinedSizesSection() {
    final sizeInputController = TextEditingController();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Defined Sizes',
          style: TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w600,
            color: Color(0xFF202223),
          ),
        ),
        const SizedBox(height: 4),
        const Text(
          'Enter the available sizes for this product (e.g. S, M, L, XL).',
          style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: TextField(
                controller: sizeInputController,
                decoration: const InputDecoration(
                  hintText: 'Enter sizes (e.g. S, M, L)',
                  isDense: true,
                  border: OutlineInputBorder(),
                ),
                style: const TextStyle(fontSize: 13),
              ),
            ),
            const SizedBox(width: 8),
            OutlinedButton(
              onPressed: () {
                final newSizes = sizeInputController.text
                    .split(',')
                    .map((s) => s.trim())
                    .where((s) => s.isNotEmpty)
                    .toList();
                if (newSizes.isEmpty) return;
                setState(() {
                  final combined = {..._definedSizes, ...newSizes}.toList();
                  _definedSizes = combined;
                });
                sizeInputController.clear();
              },
              style: OutlinedButton.styleFrom(
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 12,
                ),
                side: const BorderSide(color: Color(0xFFE2E8F0)),
              ),
              child: const Text('Add'),
            ),
          ],
        ),
        if (_definedSizes.isNotEmpty) ...[
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: _definedSizes.map((size) {
              return Chip(
                label: Text(size, style: const TextStyle(fontSize: 12)),
                deleteIcon: const Icon(Icons.close, size: 14),
                onDeleted: () {
                  setState(() {
                    _definedSizes = _definedSizes
                        .where((s) => s != size)
                        .toList();
                  });
                },
                backgroundColor: const Color(0xFFF1F5F9),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(20),
                  side: const BorderSide(color: Color(0xFFE2E8F0)),
                ),
              );
            }).toList(),
          ),
        ],
      ],
    );
  }

  static const _sizeChartTemplates = [
    (
      'shirt',
      'Men shirt',
      [
        {'key': 'chest', 'label': 'Chest'},
        {'key': 'brand_size', 'label': 'Brand size'},
        {'key': 'shoulder', 'label': 'Shoulder'},
        {'key': 'length', 'label': 'Length'},
      ],
      [
        {
          'size': '38',
          'chest': 38.5,
          'brand_size': 38,
          'shoulder': 16.5,
          'length': 29.5,
        },
        {
          'size': '40',
          'chest': 40.5,
          'brand_size': 40,
          'shoulder': 17.5,
          'length': 30.5,
        },
        {
          'size': '42',
          'chest': 42.5,
          'brand_size': 42,
          'shoulder': 18.5,
          'length': 31.0,
        },
      ],
      'Use this chart to find your best fit for full sleeve shirts. Chest is measured around the fullest part, shoulder from tip to tip, and length from the highest shoulder point down to the hem.',
    ),
    (
      'pants',
      'Men pants',
      [
        {'key': 'waist', 'label': 'Waist'},
        {'key': 'hip', 'label': 'Hip'},
        {'key': 'inseam', 'label': 'Inseam'},
        {'key': 'length', 'label': 'Outseam length'},
      ],
      [
        {'size': '30', 'waist': 30, 'hip': 38, 'inseam': 30, 'length': 40},
        {'size': '32', 'waist': 32, 'hip': 40, 'inseam': 30, 'length': 40.5},
        {'size': '34', 'waist': 34, 'hip': 42, 'inseam': 31, 'length': 41},
      ],
      'Waist is measured around the natural waistline, hip around the widest part, inseam from crotch to ankle, and outseam length from waist to hem.',
    ),
    (
      'kurta',
      'Kurta / dress',
      [
        {'key': 'bust', 'label': 'Bust'},
        {'key': 'waist', 'label': 'Waist'},
        {'key': 'hip', 'label': 'Hip'},
        {'key': 'length', 'label': 'Length'},
      ],
      [
        {'size': 'S', 'bust': 34, 'waist': 30, 'hip': 38, 'length': 44},
        {'size': 'M', 'bust': 36, 'waist': 32, 'hip': 40, 'length': 45},
        {'size': 'L', 'bust': 38, 'waist': 34, 'hip': 42, 'length': 46},
      ],
      'Bust is measured around the fullest part, waist at the narrowest part, hip at the widest part, and length from shoulder to hem.',
    ),
    (
      'kids',
      'Kids costume',
      [
        {'key': 'height', 'label': 'Height (cm)'},
        {'key': 'chest', 'label': 'Chest'},
        {'key': 'waist', 'label': 'Waist'},
      ],
      [
        {'size': '3-4Y', 'height': 104, 'chest': 22, 'waist': 21},
        {'size': '5-6Y', 'height': 116, 'chest': 24, 'waist': 22},
        {'size': '7-8Y', 'height': 128, 'chest': 26, 'waist': 23},
      ],
      'Use child height as the main reference. Chest and waist are measured around the fullest part while the child is standing straight.',
    ),
  ];

  void _applySizeChartTemplate(String? templateId) {
    if (templateId == null || templateId.isEmpty) {
      setState(() {
        _selectedSizeChartTemplateId = null;
        _sizeChartColumns = [];
        _sizeChartRows = [];
      });
      return;
    }
    final t = _sizeChartTemplates.where((x) => x.$1 == templateId).firstOrNull;
    if (t == null) return;
    // Full replace: like web applyTemplate - onColumnsChange(template.columns), onRowsChange(template.rows)
    final newColumns = <Map<String, String>>[
      for (final c in t.$3) {'key': c['key']!, 'label': c['label']!},
    ];
    final newRows = <Map<String, dynamic>>[
      for (final r in t.$4) Map<String, dynamic>.from(r),
    ];
    setState(() {
      _selectedSizeChartTemplateId = templateId;
      _sizeChartColumns = newColumns;
      _sizeChartRows = newRows;
      if (_sizeChartGuidelinesController.text.trim().isEmpty) {
        _sizeChartGuidelinesController.text = t.$5;
      }
    });
  }

  Widget _tableHeaderCell(String text) {
    return _MarqueeHeader(text: text);
  }

  Widget _tableCell({
    required String value,
    required void Function(String) onChanged,
  }) {
    return Padding(
      padding: const EdgeInsets.all(4),
      child: _SizeChartTableCell(value: value, onChanged: onChanged),
    );
  }

  Widget _tableRemoveCell(VoidCallback onRemove) {
    return Center(
      child: IconButton(
        icon: const Icon(Icons.close, size: 18, color: Color(0xFFEF4444)),
        onPressed: onRemove,
        padding: const EdgeInsets.all(4),
        constraints: const BoxConstraints(minWidth: 36, minHeight: 36),
      ),
    );
  }

  Widget _buildSizeChartTableSection() {
    return Column(
      key: ValueKey(
        'sizechart-${_sizeChartColumns.length}-${_sizeChartRows.length}-$_selectedSizeChartTemplateId',
      ),
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Size chart table',
          style: TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w600,
            color: Color(0xFF202223),
          ),
        ),
        const SizedBox(height: 4),
        Row(
          children: [
            const Text(
              'Template:',
              style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 4,
                ),
                decoration: BoxDecoration(
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: DropdownButtonHideUnderline(
                  child: DropdownButton<String>(
                    value: null,
                    isExpanded: true,
                    hint: Text(
                      _selectedSizeChartTemplateId != null
                          ? (_sizeChartTemplates
                                    .where(
                                      (t) =>
                                          t.$1 == _selectedSizeChartTemplateId,
                                    )
                                    .firstOrNull
                                    ?.$2 ??
                                'Choose template')
                          : 'Choose template',
                      style: TextStyle(
                        fontSize: 13,
                        color: _selectedSizeChartTemplateId != null
                            ? const Color(0xFF1A1F36)
                            : const Color(0xFF94A3B8),
                      ),
                    ),
                    items: [
                      const DropdownMenuItem<String>(
                        value: '__clear__',
                        child: Text('Clear'),
                      ),
                      ..._sizeChartTemplates.map(
                        (t) => DropdownMenuItem<String>(
                          value: t.$1,
                          child: Text(t.$2),
                        ),
                      ),
                    ],
                    onChanged: (v) {
                      if (v == null) return;
                      _applySizeChartTemplate(v == '__clear__' ? null : v);
                    },
                  ),
                ),
              ),
            ),
            const SizedBox(width: 8),
            OutlinedButton(
              onPressed: () {
                setState(() {
                  _selectedSizeChartTemplateId =
                      null; // Clear so template select will apply
                  _sizeChartRows = [
                    ..._sizeChartRows,
                    {'size': ''},
                  ];
                });
              },
              style: OutlinedButton.styleFrom(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 8,
                ),
              ),
              child: const Text('Add row'),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            const Text(
              'Columns:',
              style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(
                color: const Color(0xFFF1F5F9),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: const Text(
                'Size',
                style: TextStyle(fontSize: 12, fontWeight: FontWeight.w500),
              ),
            ),
            ..._sizeChartColumns.map((col) {
              final key = col['key']!;
              return Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  SizedBox(
                    width: 70,
                    child: TextFormField(
                      initialValue: col['label'] ?? '',
                      decoration: const InputDecoration(
                        isDense: true,
                        contentPadding: EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 4,
                        ),
                        border: OutlineInputBorder(),
                      ),
                      style: const TextStyle(fontSize: 12),
                      onChanged: (val) {
                        setState(() {
                          final idx = _sizeChartColumns.indexWhere(
                            (c) => c['key'] == key,
                          );
                          if (idx >= 0)
                            _sizeChartColumns[idx] = {'key': key, 'label': val};
                        });
                      },
                    ),
                  ),
                  GestureDetector(
                    onTap: () {
                      setState(() {
                        _selectedSizeChartTemplateId = null;
                        _sizeChartColumns = _sizeChartColumns
                            .where((c) => c['key'] != key)
                            .toList();
                        _sizeChartRows = _sizeChartRows.map((r) {
                          final m = Map<String, dynamic>.from(r);
                          m.remove(key);
                          return m;
                        }).toList();
                      });
                    },
                    child: const Padding(
                      padding: EdgeInsets.only(left: 4),
                      child: Icon(
                        Icons.close,
                        size: 16,
                        color: Color(0xFF64748B),
                      ),
                    ),
                  ),
                ],
              );
            }),
            TextButton.icon(
              onPressed: () {
                setState(() {
                  _selectedSizeChartTemplateId =
                      null; // Clear so template select will apply
                  final k = 'col_${DateTime.now().millisecondsSinceEpoch}';
                  _sizeChartColumns = [
                    ..._sizeChartColumns,
                    {
                      'key': k,
                      'label': 'Column ${_sizeChartColumns.length + 1}',
                    },
                  ];
                });
              },
              icon: const Icon(Icons.add, size: 16),
              label: const Text('Column'),
            ),
          ],
        ),
        const SizedBox(height: 12),
        if (_sizeChartRows.isEmpty)
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 16),
            child: Text(
              'No rows yet. Choose a template or Add row to get started.',
              style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
            ),
          )
        else
          LayoutBuilder(
            builder: (context, constraints) {
              final colCount = 1 + _sizeChartColumns.length + 1;
              return Container(
                decoration: BoxDecoration(
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Table(
                  columnWidths: {
                    for (var i = 0; i < colCount; i++)
                      i: i == colCount - 1
                          ? const FixedColumnWidth(44)
                          : FlexColumnWidth(1),
                  },
                  border: TableBorder.symmetric(
                    inside: const BorderSide(color: Color(0xFFE2E8F0)),
                    outside: BorderSide.none,
                  ),
                  children: [
                    TableRow(
                      decoration: const BoxDecoration(color: Color(0xFFF8FAFC)),
                      children: [
                        _tableHeaderCell('Size'),
                        ..._sizeChartColumns.map(
                          (c) => _tableHeaderCell(c['label']?.toString() ?? ''),
                        ),
                        const Padding(
                          padding: EdgeInsets.symmetric(vertical: 8),
                          child: SizedBox.shrink(),
                        ),
                      ],
                    ),
                    ..._sizeChartRows.asMap().entries.map((entry) {
                      final i = entry.key;
                      final row = entry.value;
                      return TableRow(
                        decoration: BoxDecoration(
                          color: i.isEven
                              ? Colors.white
                              : const Color(0xFFF8FAFC),
                        ),
                        children: [
                          _tableCell(
                            value: row['size']?.toString() ?? '',
                            onChanged: (v) {
                              if (i < _sizeChartRows.length) {
                                setState(() => _sizeChartRows[i]['size'] = v);
                              }
                            },
                          ),
                          ..._sizeChartColumns.map((col) {
                            final key = col['key']!;
                            final val = row[key]?.toString() ?? '';
                            return _tableCell(
                              value: val,
                              onChanged: (v) {
                                if (i < _sizeChartRows.length) {
                                  setState(() => _sizeChartRows[i][key] = v);
                                }
                              },
                            );
                          }),
                          _tableRemoveCell(() {
                            setState(() {
                              _selectedSizeChartTemplateId = null;
                              _sizeChartRows = [..._sizeChartRows]..removeAt(i);
                            });
                          }),
                        ],
                      );
                    }),
                  ],
                ),
              );
            },
          ),
        const SizedBox(height: 16),
        const Text(
          'Measurement guidelines',
          style: TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w500,
            color: Color(0xFF202223),
          ),
        ),
        const SizedBox(height: 8),
        TextFormField(
          controller: _sizeChartGuidelinesController,
          decoration: const InputDecoration(
            hintText:
                'Describe how to measure chest, shoulder, length, etc. This text is shown under the table on the product page.',
            border: OutlineInputBorder(),
            alignLabelWithHint: true,
          ),
          maxLines: 4,
          minLines: 4,
        ),
      ],
    );
  }

  Widget _buildPricingStep() {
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
                  keyboardType: const TextInputType.numberWithOptions(
                    decimal: true,
                  ),
                  inputFormatters: [
                    FilteringTextInputFormatter.allow(RegExp(r'[\d.]')),
                  ],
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
                  keyboardType: const TextInputType.numberWithOptions(
                    decimal: true,
                  ),
                  inputFormatters: [
                    FilteringTextInputFormatter.allow(RegExp(r'[\d.]')),
                  ],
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
                Row(
                  children: [
                    Expanded(
                      child: const Text(
                        'Variants',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w600,
                          color: Color(0xFF202223),
                        ),
                      ),
                    ),
                    Checkbox(
                      value: _hasVariants,
                      onChanged: (v) {
                        setState(() {
                          _hasVariants = v ?? false;
                          if (_hasVariants && _variants.isEmpty) _addVariant();
                        });
                      },
                    ),
                    const Text(
                      'This product has variants',
                      style: TextStyle(fontSize: 13),
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                const Text(
                  'Add size, color, or other options. Each variant can have its own price and stock.',
                  style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                ),
                if (_hasVariants) ...[
                  const SizedBox(height: 16),
                  Card(
                    color: const Color(0xFFF8FAFC),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(8),
                      side: const BorderSide(
                        color: Color(0xFFE2E8F0),
                        style: BorderStyle.solid,
                      ),
                    ),
                    child: Padding(
                      padding: const EdgeInsets.all(12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'Quick generate from colors & sizes',
                            style: TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          const SizedBox(height: 4),
                          const Text(
                            'Enter comma separated values (e.g. Red, Blue and S, M, L)',
                            style: TextStyle(
                              fontSize: 11,
                              color: Color(0xFF64748B),
                            ),
                          ),
                          const SizedBox(height: 12),
                          Row(
                            children: [
                              Expanded(
                                child: TextFormField(
                                  controller: _variantColorsController,
                                  decoration: const InputDecoration(
                                    labelText: 'Colors',
                                    hintText: 'Red, Blue',
                                    isDense: true,
                                    border: OutlineInputBorder(),
                                  ),
                                ),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: TextFormField(
                                  controller: _variantSizesController,
                                  decoration: const InputDecoration(
                                    labelText: 'Sizes',
                                    hintText: 'S, M, L',
                                    isDense: true,
                                    border: OutlineInputBorder(),
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          OutlinedButton(
                            onPressed: _generateVariantsFromMatrix,
                            style: OutlinedButton.styleFrom(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 12,
                                vertical: 8,
                              ),
                            ),
                            child: const Text('Generate variants'),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  ..._variants.asMap().entries.map((entry) {
                    final i = entry.key;
                    final v = entry.value;
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: Card(
                        color: const Color(0xFFF8FAFC),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(8),
                          side: const BorderSide(color: Color(0xFFE2E8F0)),
                        ),
                        child: Padding(
                          padding: const EdgeInsets.all(12),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Text(
                                    'Variant ${i + 1}',
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                  TextButton(
                                    onPressed: () => _removeVariant(v.id),
                                    style: TextButton.styleFrom(
                                      foregroundColor: const Color(0xFFEF4444),
                                    ),
                                    child: const Text('Remove'),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 8),
                              Row(
                                children: [
                                  const Text(
                                    'Photo (optional)',
                                    style: TextStyle(
                                      fontSize: 12,
                                      color: Color(0xFF64748B),
                                    ),
                                  ),
                                  const SizedBox(width: 12),
                                  if (v.imageUrl.isNotEmpty)
                                    Stack(
                                      clipBehavior: Clip.none,
                                      children: [
                                        ClipRRect(
                                          borderRadius: BorderRadius.circular(
                                            8,
                                          ),
                                          child: Image.network(
                                            v.imageUrl,
                                            width: 56,
                                            height: 56,
                                            fit: BoxFit.cover,
                                            errorBuilder: (_, __, ___) =>
                                                Container(
                                                  width: 56,
                                                  height: 56,
                                                  color: const Color(
                                                    0xFFF1F5F9,
                                                  ),
                                                  child: const Icon(
                                                    Icons.broken_image,
                                                    color: Color(0xFF94A3B8),
                                                  ),
                                                ),
                                          ),
                                        ),
                                        Positioned(
                                          top: -4,
                                          right: -4,
                                          child: GestureDetector(
                                            onTap: () =>
                                                _removeVariantImage(v.id),
                                            child: Container(
                                              padding: const EdgeInsets.all(4),
                                              decoration: const BoxDecoration(
                                                color: Color(0xFFEF4444),
                                                shape: BoxShape.circle,
                                              ),
                                              child: const Icon(
                                                Icons.close,
                                                size: 12,
                                                color: Colors.white,
                                              ),
                                            ),
                                          ),
                                        ),
                                      ],
                                    )
                                  else
                                    GestureDetector(
                                      onTap: _uploadingVariantId != null
                                          ? null
                                          : () => _pickAndUploadVariantImage(
                                              v.id,
                                            ),
                                      child: Container(
                                        width: 56,
                                        height: 56,
                                        decoration: BoxDecoration(
                                          color: Colors.white,
                                          borderRadius: BorderRadius.circular(
                                            8,
                                          ),
                                          border: Border.all(
                                            color: const Color(0xFFE2E8F0),
                                          ),
                                        ),
                                        child: _uploadingVariantId == v.id
                                            ? const Center(
                                                child: SizedBox(
                                                  width: 20,
                                                  height: 20,
                                                  child:
                                                      CircularProgressIndicator(
                                                        strokeWidth: 2,
                                                      ),
                                                ),
                                              )
                                            : const Icon(
                                                Icons.add_photo_alternate,
                                                size: 24,
                                                color: Color(0xFF94A3B8),
                                              ),
                                      ),
                                    ),
                                ],
                              ),
                              const SizedBox(height: 8),
                              Row(
                                children: [
                                  Expanded(
                                    child: _VariantTextField(
                                      value: v.size,
                                      label: 'Size',
                                      onChanged: (val) =>
                                          _updateVariant(v.id, 'size', val),
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  Expanded(
                                    child: _VariantTextField(
                                      value: v.color,
                                      label: 'Color',
                                      onChanged: (val) =>
                                          _updateVariant(v.id, 'color', val),
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 8),
                              Row(
                                children: [
                                  Expanded(
                                    child: _VariantTextField(
                                      value: v.price,
                                      label: 'Price',
                                      keyboardType:
                                          const TextInputType.numberWithOptions(
                                            decimal: true,
                                          ),
                                      inputFormatters: [
                                        FilteringTextInputFormatter.allow(
                                          RegExp(r'[\d.]'),
                                        ),
                                      ],
                                      onChanged: (val) =>
                                          _updateVariant(v.id, 'price', val),
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  Expanded(
                                    child: _VariantTextField(
                                      value: v.compareAtPrice,
                                      label: 'MRP',
                                      keyboardType:
                                          const TextInputType.numberWithOptions(
                                            decimal: true,
                                          ),
                                      inputFormatters: [
                                        FilteringTextInputFormatter.allow(
                                          RegExp(r'[\d.]'),
                                        ),
                                      ],
                                      onChanged: (val) => _updateVariant(
                                        v.id,
                                        'compareAtPrice',
                                        val,
                                      ),
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  Expanded(
                                    child: _VariantTextField(
                                      value: v.stockQuantity,
                                      label: 'Stock',
                                      keyboardType: TextInputType.number,
                                      inputFormatters: [
                                        FilteringTextInputFormatter.digitsOnly,
                                      ],
                                      onChanged: (val) => _updateVariant(
                                        v.id,
                                        'stockQuantity',
                                        val,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 8),
                              Row(
                                children: [
                                  Expanded(
                                    child: _VariantTextField(
                                      value: v.material,
                                      label: 'Material',
                                      onChanged: (val) =>
                                          _updateVariant(v.id, 'material', val),
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  Expanded(
                                    child: _VariantTextField(
                                      value: v.style,
                                      label: 'Style',
                                      onChanged: (val) =>
                                          _updateVariant(v.id, 'style', val),
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 8),
                              Row(
                                children: [
                                  Expanded(
                                    child: _VariantTextField(
                                      value: v.sku,
                                      label: 'SKU',
                                      onChanged: (val) =>
                                          _updateVariant(v.id, 'sku', val),
                                    ),
                                  ),
                                  Flexible(
                                    child: CheckboxListTile(
                                      title: const Text(
                                        'Available',
                                        style: TextStyle(fontSize: 12),
                                      ),
                                      value: v.isAvailable,
                                      onChanged: (val) => _updateVariant(
                                        v.id,
                                        'isAvailable',
                                        val ?? true,
                                      ),
                                      controlAffinity:
                                          ListTileControlAffinity.leading,
                                      contentPadding: EdgeInsets.zero,
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ),
                    );
                  }),
                  OutlinedButton.icon(
                    onPressed: _addVariant,
                    icon: const Icon(Icons.add, size: 18),
                    label: const Text('Add variant'),
                  ),
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildSEOStep(List<CategorySummary> categories) {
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
                const Text(
                  'Search engine listing',
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w600,
                    color: Color(0xFF202223),
                  ),
                ),
                const SizedBox(height: 4),
                const Text(
                  'Optional. Improves how your product appears in search results.',
                  style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _metaTitleController,
                  decoration: const InputDecoration(
                    labelText: 'Page title',
                    hintText: 'Defaults to product name',
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 8),
                TextFormField(
                  controller: _metaDescController,
                  decoration: const InputDecoration(
                    labelText: 'Meta description',
                    hintText: 'Brief description for search',
                    border: OutlineInputBorder(),
                  ),
                  maxLines: 3,
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        _buildOrganizationStep(categories),
      ],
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
                const Text(
                  'Status',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  value: _isActive ? 'active' : 'draft',
                  decoration: const InputDecoration(
                    border: OutlineInputBorder(),
                  ),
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
                const Text(
                  'Organization',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
                ),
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
                    const DropdownMenuItem(
                      value: '',
                      child: Text('Select category'),
                    ),
                    ...categories.map(
                      (c) => DropdownMenuItem(value: c.id, child: Text(c.name)),
                    ),
                  ],
                  onChanged: (v) => setState(
                    () => _categoryId = v?.isEmpty ?? true ? null : v,
                  ),
                ),
                const SizedBox(height: 16),
                const Text(
                  'Gender *',
                  style: TextStyle(fontSize: 14, fontWeight: FontWeight.w500),
                ),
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
                const Text(
                  'Age group *',
                  style: TextStyle(fontSize: 14, fontWeight: FontWeight.w500),
                ),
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
                const Text(
                  'Inventory',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 12),
                CheckboxListTile(
                  title: const Text('Track quantity'),
                  value: _trackInventory,
                  onChanged: (v) =>
                      setState(() => _trackInventory = v ?? false),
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
