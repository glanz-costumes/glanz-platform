import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/widgets/shimmer_loading.dart';
import '../../categories/controllers/category_controller.dart';
import '../../home/models/home_models.dart';

/// Category icons displayed as a 2-row horizontal-scrolling grid,
/// matching the web-customer `CategoryGrid variant="icons"` layout.
class CategoryIconsRow extends ConsumerWidget {
  const CategoryIconsRow({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final categoriesAsync = ref.watch(categoriesProvider);

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border(bottom: BorderSide(color: Colors.grey.shade100)),
      ),
      padding: const EdgeInsets.symmetric(vertical: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header row
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Expanded(
                  child: Center(
                    child: Text(
                      'Shop by Category',
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.bold,
                        color: Colors.grey.shade900,
                      ),
                    ),
                  ),
                ),
                GestureDetector(
                  onTap: () => context.go('/categories'),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        'See All',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.bold,
                          color: Theme.of(context).primaryColor,
                        ),
                      ),
                      Icon(
                        Icons.chevron_right,
                        size: 18,
                        color: Theme.of(context).primaryColor,
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // 2-row grid (horizontal scroll)
          SizedBox(
            height: 210,
            child: categoriesAsync.when(
              loading: () => _buildLoadingGrid(),
              error: (err, _) => Center(child: Text('Error: $err')),
              data: (categories) {
                if (categories.isEmpty) return const SizedBox.shrink();
                // Split into 2 rows
                final halfLen = (categories.length / 2).ceil();
                final row1 = categories.sublist(0, halfLen);
                final row2 = categories.sublist(
                  halfLen,
                  categories.length.clamp(0, categories.length),
                );

                return SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Column(
                    children: [
                      _buildCategoryRow(context, row1),
                      const SizedBox(height: 12),
                      _buildCategoryRow(context, row2),
                    ],
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCategoryRow(
    BuildContext context,
    List<CategorySummary> categories,
  ) {
    return Row(
      children: categories.map((category) {
        return Padding(
          padding: const EdgeInsets.only(right: 24),
          child: _CategoryIconItem(category: category),
        );
      }).toList(),
    );
  }

  Widget _buildLoadingGrid() {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Column(
        children: [
          Row(
            children: List.generate(
              5,
              (_) => const Padding(
                padding: EdgeInsets.only(right: 24),
                child: Column(
                  children: [
                    CircleSkeleton(size: 64),
                    SizedBox(height: 8),
                    TextSkeleton(width: 50, height: 12),
                  ],
                ),
              ),
            ),
          ),
          const SizedBox(height: 12),
          Row(
            children: List.generate(
              5,
              (_) => const Padding(
                padding: EdgeInsets.only(right: 24),
                child: Column(
                  children: [
                    CircleSkeleton(size: 64),
                    SizedBox(height: 8),
                    TextSkeleton(width: 50, height: 12),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _CategoryIconItem extends StatefulWidget {
  const _CategoryIconItem({required this.category});
  final CategorySummary category;

  @override
  State<_CategoryIconItem> createState() => _CategoryIconItemState();
}

class _CategoryIconItemState extends State<_CategoryIconItem>
    with AutomaticKeepAliveClientMixin {
  @override
  bool get wantKeepAlive => true;

  @override
  Widget build(BuildContext context) {
    super.build(context);
    final category = widget.category;
    return GestureDetector(
      onTap: () =>
          context.push('/categories/products?category=${category.slug}'),
      child: SizedBox(
        width: 80,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 64,
              height: 64,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                border: Border.all(color: Colors.grey.shade200, width: 2),
                color: Colors.white,
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.04),
                    blurRadius: 4,
                    offset: const Offset(0, 2),
                  ),
                ],
              ),
              clipBehavior: Clip.antiAlias,
              child: category.imageUrl != null
                  ? CachedNetworkImage(
                      imageUrl: category.imageUrl!,
                      width: double.infinity,
                      height: double.infinity,
                      fit: BoxFit.cover,
                      placeholder: (context, url) =>
                          const CircleSkeleton(size: 56),
                      errorWidget: (context, url, error) => const Center(
                        child: Icon(
                          Icons.category_outlined,
                          size: 24,
                          color: Colors.grey,
                        ),
                      ),
                    )
                  : const Center(
                      child: Icon(
                        Icons.category_outlined,
                        size: 24,
                        color: Colors.grey,
                      ),
                    ),
            ),
            const SizedBox(height: 8),
            Text(
              category.name,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w500,
                color: Colors.grey.shade700,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
