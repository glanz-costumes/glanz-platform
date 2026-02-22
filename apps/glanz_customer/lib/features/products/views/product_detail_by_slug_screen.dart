import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../home/models/home_models.dart';
import '../controllers/products_controller.dart';
import 'product_detail_screen.dart';

/// Loads a product by its slug from a deep link and shows [ProductDetailScreen].
class ProductDetailBySlugScreen extends ConsumerStatefulWidget {
  const ProductDetailBySlugScreen({
    super.key,
    required this.slug,
    this.initialColorId,
    this.initialVariantId,
  });

  final String slug;
  final String? initialColorId;
  final String? initialVariantId;

  @override
  ConsumerState<ProductDetailBySlugScreen> createState() =>
      _ProductDetailBySlugScreenState();
}

class _ProductDetailBySlugScreenState
    extends ConsumerState<ProductDetailBySlugScreen> {
  ProductWithVariants? _product;
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadProduct();
  }

  Future<void> _loadProduct() async {
    try {
      final repo = ref.read(productsRepositoryProvider);
      final product = await repo.getProductBySlug(widget.slug);
      if (!mounted) return;
      if (product == null) {
        setState(() {
          _loading = false;
          _error = 'Product not found';
        });
      } else {
        setState(() {
          _loading = false;
          _product = product;
        });
      }
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'Failed to load product';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return Scaffold(
        appBar: AppBar(),
        body: const Center(child: CircularProgressIndicator()),
      );
    }

    if (_error != null || _product == null) {
      return Scaffold(
        appBar: AppBar(),
        body: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.error_outline, size: 48, color: Colors.grey.shade400),
              const SizedBox(height: 16),
              Text(
                _error ?? 'Product not found',
                style: TextStyle(fontSize: 16, color: Colors.grey.shade600),
              ),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: () => Navigator.of(context).pop(),
                child: const Text('Go Back'),
              ),
            ],
          ),
        ),
      );
    }

    return ProductDetailScreen(
      product: _product!,
      initialColorId: widget.initialColorId,
      initialVariantId: widget.initialVariantId,
    );
  }
}
