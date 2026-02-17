import 'dart:async';

import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:hive/hive.dart';
import 'package:intl/intl.dart';

import '../../home/models/home_models.dart';
import '../../products/views/product_detail_screen.dart';
import '../data/search_repository.dart';

const _primary = Color(0xFF2E338E);
const _textDark = Color(0xFF111827);
const _maxRecentSearches = 5;
const _recentSearchesBoxName = 'recent_searches';

final _currencyFormat = NumberFormat('#,##,###', 'en_IN');

/// Popular categories shown on initial state (matching web).
const _popularCategories = [
  {'name': 'Traditional Wear', 'icon': Icons.checkroom},
  {'name': 'Accessories', 'icon': Icons.watch},
  {'name': "Men's Collection", 'icon': Icons.man},
  {'name': "Women's Fashion", 'icon': Icons.woman},
  {'name': 'New Arrivals', 'icon': Icons.new_releases_outlined},
  {'name': 'Kids & Baby', 'icon': Icons.child_care},
];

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
    _focusNode.addListener(() => setState(() {}));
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

  // ── Recent searches (Hive) ──────────────────────────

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
      final values = box.values.toList();
      final idx = values.indexOf(query);
      if (idx >= 0) await box.deleteAt(idx);
      await box.add(query);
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

  // ── Search logic ────────────────────────────────────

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
    context.push(
      '/search-products?search=${Uri.encodeComponent(query.trim())}',
    );
  }

  void _navigateToProduct(ProductWithVariants product) {
    _saveSearch(_controller.text.trim());
    context.pushNamed(ProductDetailScreen.routeName, extra: product);
  }

  void _navigateToCategory(CategorySummary category) {
    _saveSearch(_controller.text.trim());
    context.push(
      '/search-products?category=${Uri.encodeComponent(category.slug)}',
    );
  }

  void _searchPopularCategory(String name) {
    _controller.text = name;
    _submitSearch(name);
  }

  // ── Build ───────────────────────────────────────────

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF9FAFB),
      body: SafeArea(
        child: Column(
          children: [
            _buildSearchHeader(),
            Expanded(child: _buildBody()),
          ],
        ),
      ),
    );
  }

  // ── Sticky search header ───────────────────────────

  Widget _buildSearchHeader() {
    return Container(
      padding: const EdgeInsets.fromLTRB(12, 12, 16, 12),
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(bottom: BorderSide(color: Color(0xFFE5E7EB), width: 1)),
      ),
      child: Row(
        children: [
          // Back button
          GestureDetector(
            onTap: () {
              if (Navigator.of(context).canPop()) {
                Navigator.of(context).pop();
              } else {
                context.go('/');
              }
            },
            child: const Padding(
              padding: EdgeInsets.all(4),
              child: Icon(Icons.arrow_back, size: 24, color: _textDark),
            ),
          ),
          const SizedBox(width: 8),

          // Search input
          Expanded(
            child: Container(
              height: 42,
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(
                  color: _focusNode.hasFocus
                      ? _primary
                      : const Color(0xFFE5E7EB),
                  width: _focusNode.hasFocus ? 1.5 : 1,
                ),
              ),
              child: Row(
                children: [
                  const Padding(
                    padding: EdgeInsets.only(left: 12, right: 8),
                    child: Icon(Icons.search, size: 20, color: Colors.grey),
                  ),
                  Expanded(
                    child: TextField(
                      controller: _controller,
                      focusNode: _focusNode,
                      autofocus: true,
                      textInputAction: TextInputAction.search,
                      style: const TextStyle(fontSize: 14, color: _textDark),
                      decoration: InputDecoration(
                        hintText: 'Search for products...',
                        hintStyle: TextStyle(
                          color: Colors.grey.shade400,
                          fontSize: 14,
                        ),
                        border: InputBorder.none,
                        enabledBorder: InputBorder.none,
                        focusedBorder: InputBorder.none,
                        filled: false,
                        isDense: true,
                        contentPadding: const EdgeInsets.symmetric(
                          vertical: 10,
                        ),
                      ),
                      onChanged: _onSearchChanged,
                      onSubmitted: _submitSearch,
                    ),
                  ),

                  // Loading or clear
                  if (_isLoading)
                    const Padding(
                      padding: EdgeInsets.only(right: 10),
                      child: SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: _primary,
                        ),
                      ),
                    )
                  else if (_controller.text.isNotEmpty)
                    GestureDetector(
                      onTap: () {
                        _controller.clear();
                        _onSearchChanged('');
                      },
                      child: const Padding(
                        padding: EdgeInsets.only(right: 10),
                        child: Icon(Icons.close, size: 18, color: Colors.grey),
                      ),
                    ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ── Body content ───────────────────────────────────

  Widget _buildBody() {
    final query = _controller.text.trim();

    // Loading skeleton
    if (_isLoading) {
      return _buildLoadingSkeleton();
    }

    // Suggestions
    if (query.length >= 2 && _suggestions != null) {
      if (_suggestions!.isEmpty) return _buildNoResults(query);
      return _buildSuggestionResults();
    }

    // Default: recent + popular categories + hint
    return _buildInitialState();
  }

  // ── Initial state (no query) ──────────────────────

  Widget _buildInitialState() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // Recent searches as chips
        if (_recentSearches.isNotEmpty) ...[
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Recently Searched',
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                  color: _textDark,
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
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: _recentSearches.map((term) {
              return GestureDetector(
                onTap: () {
                  _controller.text = term;
                  _submitSearch(term);
                },
                onLongPress: () => _removeRecentSearch(term),
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 8,
                  ),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF9FAFB),
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: const Color(0xFFE5E7EB)),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        Icons.history,
                        size: 14,
                        color: Colors.grey.shade500,
                      ),
                      const SizedBox(width: 6),
                      Text(
                        term,
                        style: TextStyle(
                          fontSize: 13,
                          color: Colors.grey.shade700,
                        ),
                      ),
                    ],
                  ),
                ),
              );
            }).toList(),
          ),
          const SizedBox(height: 28),
        ],

        // Popular categories
        const Text(
          'Popular Categories',
          style: TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w700,
            color: _textDark,
          ),
        ),
        const SizedBox(height: 12),
        GridView.count(
          crossAxisCount: 3,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 10,
          crossAxisSpacing: 10,
          childAspectRatio: 1.6,
          children: _popularCategories.map((cat) {
            return GestureDetector(
              onTap: () => _searchPopularCategory(cat['name'] as String),
              child: Container(
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: const Color(0xFFE5E7EB)),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.04),
                      blurRadius: 4,
                      offset: const Offset(0, 1),
                    ),
                  ],
                ),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(cat['icon'] as IconData, size: 20, color: _primary),
                    const SizedBox(height: 4),
                    Text(
                      cat['name'] as String,
                      textAlign: TextAlign.center,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                        color: _textDark,
                      ),
                    ),
                  ],
                ),
              ),
            );
          }).toList(),
        ),

        const SizedBox(height: 28),

        // Hint text
        Center(
          child: Text(
            'Try searching for "Suit", "Saree" or "Jewelry"',
            style: TextStyle(
              fontSize: 13,
              color: Colors.grey.shade400,
              fontStyle: FontStyle.italic,
            ),
          ),
        ),
      ],
    );
  }

  // ── Loading skeleton ──────────────────────────────

  Widget _buildLoadingSkeleton() {
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        children: List.generate(3, (i) {
          return Padding(
            padding: const EdgeInsets.only(bottom: 16),
            child: Row(
              children: [
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    color: Colors.grey.shade200,
                    borderRadius: BorderRadius.circular(10),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        height: 14,
                        width: double.infinity,
                        decoration: BoxDecoration(
                          color: Colors.grey.shade200,
                          borderRadius: BorderRadius.circular(4),
                        ),
                      ),
                      const SizedBox(height: 8),
                      Container(
                        height: 12,
                        width: 80,
                        decoration: BoxDecoration(
                          color: Colors.grey.shade200,
                          borderRadius: BorderRadius.circular(4),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          );
        }),
      ),
    );
  }

  // ── Suggestion results ────────────────────────────

  Widget _buildSuggestionResults() {
    final s = _suggestions!;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // Categories
        if (s.categories.isNotEmpty) ...[
          Container(
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: const Color(0xFFE5E7EB)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Padding(
                  padding: EdgeInsets.fromLTRB(14, 14, 14, 8),
                  child: Text(
                    'CATEGORIES',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.bold,
                      letterSpacing: 1,
                      color: Colors.grey,
                    ),
                  ),
                ),
                ...s.categories.asMap().entries.map((entry) {
                  final idx = entry.key;
                  final cat = entry.value;
                  final isLast = idx == s.categories.length - 1;
                  return Column(
                    children: [
                      InkWell(
                        onTap: () => _navigateToCategory(cat),
                        borderRadius: isLast
                            ? const BorderRadius.vertical(
                                bottom: Radius.circular(14),
                              )
                            : BorderRadius.zero,
                        child: Padding(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 10,
                          ),
                          child: Row(
                            children: [
                              ClipRRect(
                                borderRadius: BorderRadius.circular(8),
                                child: SizedBox(
                                  width: 40,
                                  height: 40,
                                  child: cat.imageUrl != null
                                      ? CachedNetworkImage(
                                          imageUrl: cat.imageUrl!,
                                          fit: BoxFit.cover,
                                          placeholder: (_, __) => Container(
                                            color: _primary.withValues(
                                              alpha: 0.08,
                                            ),
                                            child: const Icon(
                                              Icons.category_outlined,
                                              color: _primary,
                                              size: 18,
                                            ),
                                          ),
                                          errorWidget: (_, __, ___) =>
                                              Container(
                                                color: _primary.withValues(
                                                  alpha: 0.08,
                                                ),
                                                child: const Icon(
                                                  Icons.category_outlined,
                                                  color: _primary,
                                                  size: 18,
                                                ),
                                              ),
                                        )
                                      : Container(
                                          color: _primary.withValues(
                                            alpha: 0.08,
                                          ),
                                          child: const Icon(
                                            Icons.category_outlined,
                                            color: _primary,
                                            size: 18,
                                          ),
                                        ),
                                ),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      cat.name,
                                      style: const TextStyle(
                                        fontWeight: FontWeight.w600,
                                        fontSize: 14,
                                        color: _textDark,
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      'Category',
                                      style: TextStyle(
                                        fontSize: 11,
                                        color: Colors.grey.shade500,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              const Icon(
                                Icons.chevron_right,
                                size: 20,
                                color: Colors.grey,
                              ),
                            ],
                          ),
                        ),
                      ),
                      if (!isLast)
                        Divider(
                          height: 1,
                          indent: 14,
                          endIndent: 14,
                          color: Colors.grey.shade100,
                        ),
                    ],
                  );
                }),
              ],
            ),
          ),
          const SizedBox(height: 14),
        ],

        // Products
        if (s.products.isNotEmpty) ...[
          Container(
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: const Color(0xFFE5E7EB)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Padding(
                  padding: EdgeInsets.fromLTRB(14, 14, 14, 8),
                  child: Text(
                    'PRODUCTS',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.bold,
                      letterSpacing: 1,
                      color: Colors.grey,
                    ),
                  ),
                ),
                ...s.products.asMap().entries.map((entry) {
                  final idx = entry.key;
                  final product = entry.value;
                  final isLast = idx == s.products.length - 1;
                  return Column(
                    children: [
                      InkWell(
                        onTap: () => _navigateToProduct(product),
                        borderRadius: isLast
                            ? const BorderRadius.vertical(
                                bottom: Radius.circular(14),
                              )
                            : BorderRadius.zero,
                        child: Padding(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 10,
                          ),
                          child: Row(
                            children: [
                              ClipRRect(
                                borderRadius: BorderRadius.circular(8),
                                child: SizedBox(
                                  width: 48,
                                  height: 48,
                                  child: product.displayImageUrl != null
                                      ? CachedNetworkImage(
                                          imageUrl: product.displayImageUrl!,
                                          fit: BoxFit.cover,
                                          placeholder: (_, __) => Container(
                                            color: Colors.grey.shade100,
                                          ),
                                          errorWidget: (_, __, ___) =>
                                              Container(
                                                color: Colors.grey.shade100,
                                                child: const Icon(
                                                  Icons.image,
                                                  color: Colors.grey,
                                                  size: 20,
                                                ),
                                              ),
                                        )
                                      : Container(
                                          color: Colors.grey.shade100,
                                          child: const Icon(
                                            Icons.image,
                                            color: Colors.grey,
                                            size: 20,
                                          ),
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
                                        color: _textDark,
                                      ),
                                    ),
                                    const SizedBox(height: 4),
                                    Row(
                                      children: [
                                        Text(
                                          '₹${_currencyFormat.format(product.basePrice.toInt())}',
                                          style: const TextStyle(
                                            fontWeight: FontWeight.w900,
                                            fontSize: 13,
                                            color: _primary,
                                          ),
                                        ),
                                        const SizedBox(width: 8),
                                        Container(
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 6,
                                            vertical: 2,
                                          ),
                                          decoration: BoxDecoration(
                                            color: const Color(0xFFF9FAFB),
                                            borderRadius: BorderRadius.circular(
                                              4,
                                            ),
                                          ),
                                          child: const Text(
                                            'In Stock',
                                            style: TextStyle(
                                              fontSize: 10,
                                              fontWeight: FontWeight.w600,
                                              color: Color(0xFF059669),
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ],
                                ),
                              ),
                              const Icon(
                                Icons.chevron_right,
                                size: 20,
                                color: Colors.grey,
                              ),
                            ],
                          ),
                        ),
                      ),
                      if (!isLast)
                        Divider(
                          height: 1,
                          indent: 14,
                          endIndent: 14,
                          color: Colors.grey.shade100,
                        ),
                    ],
                  );
                }),
              ],
            ),
          ),
        ],

        // See all results
        const SizedBox(height: 16),
        Center(
          child: TextButton.icon(
            onPressed: () => _submitSearch(_controller.text),
            icon: const Icon(Icons.search, size: 16),
            label: Text(
              'See all results for "${_controller.text}"',
              style: const TextStyle(fontSize: 13),
            ),
            style: TextButton.styleFrom(foregroundColor: _primary),
          ),
        ),
      ],
    );
  }

  // ── No results ────────────────────────────────────

  Widget _buildNoResults(String query) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.only(top: 60),
        child: Column(
          children: [
            Icon(Icons.search_off, size: 48, color: Colors.grey.shade300),
            const SizedBox(height: 16),
            Text(
              'No results found for "$query"',
              style: const TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w600,
                color: _textDark,
              ),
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
