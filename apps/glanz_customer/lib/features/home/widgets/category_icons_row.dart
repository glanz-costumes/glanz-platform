import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/widgets/shimmer_loading.dart';
import '../../categories/controllers/category_controller.dart';
import '../../products/views/products_screen.dart';
import '../models/home_models.dart';

/// Pastel background colors matching web's CategoryRibbon BG_COLORS.
const _ribbonBgColors = [
  Color(0xFFF3E8FF), // purple-50
  Color(0xFFFEE2E2), // red-50
  Color(0xFFDBEAFE), // blue-50
  Color(0xFFDCFCE7), // green-50
  Color(0xFFFFF7ED), // orange-50
  Color(0xFFF0FDFA), // teal-50
];

/// Category ribbon — single-row horizontal scroll with colored rounded
/// backgrounds, matching the web-customer `CategoryRibbon` component.
class CategoryIconsRow extends ConsumerWidget {
  const CategoryIconsRow({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final categoriesAsync = ref.watch(categoriesProvider);

    return Container(
      color: Colors.white,
      padding: const EdgeInsets.symmetric(vertical: 16),
      child: SizedBox(
        height: 90,
        child: categoriesAsync.when(
          loading: () => _buildLoadingRibbon(),
          error: (err, _) => Center(child: Text('Error: $err')),
          data: (categories) {
            // Home ribbon should only show root categories with products (Top Categories logic)
            final displayCategories = categories
                .where((c) => c.parentId == null && (c.productCount ?? 0) > 0)
                .take(14)
                .toList();

            if (displayCategories.isEmpty) return const SizedBox.shrink();

            return ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              itemCount: displayCategories.length,
              separatorBuilder: (_, __) => const SizedBox(width: 16),
              itemBuilder: (context, index) {
                return _RibbonItem(
                  category: displayCategories[index],
                  bgColor: _ribbonBgColors[index % _ribbonBgColors.length],
                );
              },
            );
          },
        ),
      ),
    );
  }

  Widget _buildLoadingRibbon() {
    return ListView.separated(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      itemCount: 8,
      separatorBuilder: (_, __) => const SizedBox(width: 16),
      itemBuilder: (_, __) => const Column(
        children: [
          ImageSkeleton(width: 56, height: 56, borderRadius: 16),
          SizedBox(height: 8),
          TextSkeleton(width: 50, height: 10),
        ],
      ),
    );
  }
}

class _RibbonItem extends StatefulWidget {
  const _RibbonItem({required this.category, required this.bgColor});
  final CategorySummary category;
  final Color bgColor;

  @override
  State<_RibbonItem> createState() => _RibbonItemState();
}

class _RibbonItemState extends State<_RibbonItem>
    with AutomaticKeepAliveClientMixin {
  @override
  bool get wantKeepAlive => true;

  @override
  Widget build(BuildContext context) {
    super.build(context);
    final category = widget.category;
    return GestureDetector(
      onTap: () => context.pushNamed(
        ProductsScreen.routeName,
        queryParameters: {'category': category.slug},
      ),
      child: SizedBox(
        width: 75,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            // Colored rounded container matching web's rounded-2xl bg-{color}-50
            Container(
              width: 56,
              height: 56,
              decoration: BoxDecoration(
                color: widget.bgColor,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(
                  color: Colors.grey.shade100.withValues(alpha: 0.5),
                ),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.03),
                    blurRadius: 4,
                    offset: const Offset(0, 2),
                  ),
                ],
              ),
              clipBehavior: Clip.antiAlias,
              child: Padding(
                padding: const EdgeInsets.all(4),
                child: category.imageUrl != null
                    ? CachedNetworkImage(
                        imageUrl: category.imageUrl!,
                        fit: BoxFit.contain,
                        placeholder: (context, url) =>
                            const ImageSkeleton(borderRadius: 12),
                        errorWidget: (context, url, error) => const Center(
                          child: Icon(
                            Icons.category_outlined,
                            size: 22,
                            color: Colors.grey,
                          ),
                        ),
                      )
                    : const Center(
                        child: Icon(
                          Icons.category_outlined,
                          size: 22,
                          color: Colors.grey,
                        ),
                      ),
              ),
            ),
            const SizedBox(height: 8),
            // text-[9px] font-black uppercase tracking-tighter
            Text(
              category.name.toUpperCase(),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 9,
                fontWeight: FontWeight.w900,
                color: Colors.grey.shade800,
                letterSpacing: -0.3,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
