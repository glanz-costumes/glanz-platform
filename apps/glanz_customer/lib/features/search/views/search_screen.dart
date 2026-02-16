import 'dart:async';

import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:hive/hive.dart';

import '../../home/models/home_models.dart';
import '../../products/views/product_detail_screen.dart';
import '../../products/views/products_screen.dart';
import '../data/search_repository.dart';

const _primary = Color(0xFF2E338E);
const _maxRecentSearches = 5;
const _recentSearchesBoxName = 'recent_searches';

class SearchScreen extends ConsumerStatefulWidget {
  const SearchScreen({super.key});

  static const routeName = 'search';

  @override
  ConsumerState<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends ConsumerState<SearchScreen> {
  final _controller = TextEditingController();
  final _focusNode = FocusNode();

  Timer? _debounce;
  SearchSuggestion? _suggestions;
  bool _isLoading = false;
  List<String> _recentSearches = [];

  @override
  void initState() {
    super.initState();
    _loadRecentSearches();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _focusNode.requestFocus();
    });
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _controller.dispose();
    _focusNode.dispose();
    super.dispose();
  }

  Future<void> _loadRecentSearches() async {
    try {
      final box = await Hive.openBox<String>(_recentSearchesBoxName);
      setState(() {
        _recentSearches = box.values.toList().reversed.toList();
      });
    } catch (_) {}
  }

  Future<void> _saveSearch(String query) async {
    if (query.trim().isEmpty) return;
    try {
      final box = await Hive.openBox<String>(_recentSearchesBoxName);
      // Remove existing duplicate
      final values = box.values.toList();
      final idx = values.indexOf(query);
      if (idx >= 0) await box.deleteAt(idx);
      // Add to end
      await box.add(query);
      // Trim to max
      while (box.length > _maxRecentSearches) {
        await box.deleteAt(0);
      }
      _loadRecentSearches();
    } catch (_) {}
  }

  Future<void> _removeRecentSearch(String query) async {
    try {
      final box = await Hive.openBox<String>(_recentSearchesBoxName);
      final values = box.values.toList();
      final idx = values.indexOf(query);
      if (idx >= 0) await box.deleteAt(idx);
      _loadRecentSearches();
    } catch (_) {}
  }

  Future<void> _clearAllRecent() async {
    try {
      final box = await Hive.openBox<String>(_recentSearchesBoxName);
      await box.clear();
      setState(() => _recentSearches = []);
    } catch (_) {}
  }

  void _onSearchChanged(String query) {
    _debounce?.cancel();
    if (query.trim().length < 2) {
      setState(() {
        _suggestions = null;
        _isLoading = false;
      });
      return;
    }
    setState(() => _isLoading = true);
    _debounce = Timer(const Duration(milliseconds: 300), () async {
      final repo = ref.read(searchRepositoryProvider);
      final results = await repo.getSuggestions(query.trim());
      if (mounted && _controller.text == query) {
        setState(() {
          _suggestions = results;
          _isLoading = false;
        });
      }
    });
  }

  void _submitSearch(String query) {
    if (query.trim().isEmpty) return;
    _saveSearch(query.trim());
    context.pushNamed(
      ProductsScreen.routeName,
      queryParameters: {'search': query.trim()},
    );
  }

  void _navigateToProduct(ProductWithVariants product) {
    _saveSearch(_controller.text.trim());
    context.pushNamed(ProductDetailScreen.routeName, extra: product);
  }

  void _navigateToCategory(CategorySummary category) {
    _saveSearch(_controller.text.trim());
    context.pushNamed(
      ProductsScreen.routeName,
      queryParameters: {'category': category.slug},
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0,
        titleSpacing: 0,
        title: TextField(
          controller: _controller,
          focusNode: _focusNode,
          autofocus: true,
          textInputAction: TextInputAction.search,
          decoration: InputDecoration(
            hintText: 'Search products, categories...',
            hintStyle: TextStyle(color: Colors.grey.shade400, fontSize: 15),
            border: InputBorder.none,
            contentPadding: const EdgeInsets.symmetric(vertical: 12),
            suffixIcon: _controller.text.isNotEmpty
                ? IconButton(
                    icon: const Icon(Icons.close, size: 20),
                    onPressed: () {
                      _controller.clear();
                      _onSearchChanged('');
                    },
                  )
                : null,
          ),
          onChanged: _onSearchChanged,
          onSubmitted: _submitSearch,
        ),
      ),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    final query = _controller.text.trim();

    // Show loading
    if (_isLoading) {
      return const Center(
        child: Padding(
          padding: EdgeInsets.only(top: 40),
          child: CircularProgressIndicator(color: _primary, strokeWidth: 2),
        ),
      );
    }

    // Show suggestions if query is active and we have results
    if (query.length >= 2 && _suggestions != null) {
      if (_suggestions!.isEmpty) {
        return _buildNoResults(query);
      }
      return _buildSuggestionResults();
    }

    // Default: show recent searches
    return _buildRecentSearches();
  }

  Widget _buildRecentSearches() {
    if (_recentSearches.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.search, size: 64, color: Colors.grey.shade300),
            const SizedBox(height: 16),
            Text(
              'Search for products or categories',
              style: TextStyle(fontSize: 16, color: Colors.grey.shade500),
            ),
          ],
        ),
      );
    }

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Text(
              'RECENT SEARCHES',
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.bold,
                letterSpacing: 1,
                color: Colors.grey,
              ),
            ),
            GestureDetector(
              onTap: _clearAllRecent,
              child: const Text(
                'Clear All',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: _primary,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        ...List.generate(_recentSearches.length, (index) {
          final search = _recentSearches[index];
          return ListTile(
            contentPadding: EdgeInsets.zero,
            leading: const Icon(Icons.history, color: Colors.grey, size: 20),
            title: Text(search, style: const TextStyle(fontSize: 14)),
            trailing: IconButton(
              icon: const Icon(Icons.close, size: 18, color: Colors.grey),
              onPressed: () => _removeRecentSearch(search),
            ),
            onTap: () {
              _controller.text = search;
              _submitSearch(search);
            },
          );
        }),
      ],
    );
  }

  Widget _buildSuggestionResults() {
    final s = _suggestions!;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // Category suggestions
        if (s.categories.isNotEmpty) ...[
          const Text(
            'CATEGORIES',
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.bold,
              letterSpacing: 1,
              color: Colors.grey,
            ),
          ),
          const SizedBox(height: 8),
          ...s.categories.map(
            (cat) => ListTile(
              contentPadding: EdgeInsets.zero,
              leading: Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  color: _primary.withValues(alpha: 0.08),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: const Icon(
                  Icons.category_outlined,
                  color: _primary,
                  size: 20,
                ),
              ),
              title: Text(
                cat.name,
                style: const TextStyle(
                  fontWeight: FontWeight.w600,
                  fontSize: 14,
                ),
              ),
              trailing: const Icon(
                Icons.chevron_right,
                size: 20,
                color: Colors.grey,
              ),
              onTap: () => _navigateToCategory(cat),
            ),
          ),
          const SizedBox(height: 16),
        ],

        // Product suggestions
        if (s.products.isNotEmpty) ...[
          const Text(
            'PRODUCTS',
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.bold,
              letterSpacing: 1,
              color: Colors.grey,
            ),
          ),
          const SizedBox(height: 8),
          ...s.products.map(
            (product) => _ProductSuggestionTile(
              product: product,
              onTap: () => _navigateToProduct(product),
            ),
          ),
        ],

        // "See all results" link
        const SizedBox(height: 16),
        Center(
          child: TextButton.icon(
            onPressed: () => _submitSearch(_controller.text),
            icon: const Icon(Icons.search, size: 18),
            label: Text('See all results for "${_controller.text}"'),
            style: TextButton.styleFrom(foregroundColor: _primary),
          ),
        ),
      ],
    );
  }

  Widget _buildNoResults(String query) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.only(top: 60),
        child: Column(
          children: [
            Icon(Icons.search_off, size: 48, color: Colors.grey.shade300),
            const SizedBox(height: 12),
            Text(
              'No results for "$query"',
              style: TextStyle(fontSize: 16, color: Colors.grey.shade600),
            ),
            const SizedBox(height: 6),
            Text(
              'Try a different search term',
              style: TextStyle(fontSize: 13, color: Colors.grey.shade400),
            ),
          ],
        ),
      ),
    );
  }
}

class _ProductSuggestionTile extends StatelessWidget {
  const _ProductSuggestionTile({required this.product, required this.onTap});

  final ProductWithVariants product;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final imageUrl = product.displayImageUrl;
    final price = product.basePrice;

    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Row(
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(8),
              child: SizedBox(
                width: 48,
                height: 48,
                child: imageUrl != null
                    ? CachedNetworkImage(imageUrl: imageUrl, fit: BoxFit.cover)
                    : Container(
                        color: Colors.grey.shade100,
                        child: const Icon(Icons.image, color: Colors.grey),
                      ),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    product.name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontWeight: FontWeight.w600,
                      fontSize: 14,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    '₹${price.toStringAsFixed(0)}',
                    style: const TextStyle(
                      fontWeight: FontWeight.bold,
                      fontSize: 13,
                      color: _primary,
                    ),
                  ),
                ],
              ),
            ),
            const Icon(Icons.chevron_right, size: 20, color: Colors.grey),
          ],
        ),
      ),
    );
  }
}
