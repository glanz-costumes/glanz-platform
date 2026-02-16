import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../models/home_models.dart';

const _primary = Color(0xFF2E338E);

/// Horizontal list of featured vendor cards for the home screen.
class FeaturedVendorsSection extends StatelessWidget {
  const FeaturedVendorsSection({super.key, required this.vendors});

  final List<VendorSummary> vendors;

  @override
  Widget build(BuildContext context) {
    if (vendors.isEmpty) return const SizedBox.shrink();

    return SizedBox(
      height: 140,
      child: ListView.separated(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        scrollDirection: Axis.horizontal,
        clipBehavior: Clip.none,
        itemCount: vendors.length,
        separatorBuilder: (_, _) => const SizedBox(width: 14),
        itemBuilder: (context, index) {
          final v = vendors[index];
          return GestureDetector(
            onTap: () => context.push('/vendor/${v.slug}'),
            child: Container(
              width: 120,
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: Colors.grey.shade100),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.03),
                    blurRadius: 8,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  // Logo
                  Container(
                    width: 52,
                    height: 52,
                    decoration: BoxDecoration(
                      color: _primary.withValues(alpha: 0.08),
                      shape: BoxShape.circle,
                      border: Border.all(
                        color: _primary.withValues(alpha: 0.15),
                        width: 2,
                      ),
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: v.logoUrl != null
                        ? CachedNetworkImage(
                            imageUrl: v.logoUrl!,
                            fit: BoxFit.cover,
                            errorWidget: (_, _, _) =>
                                _buildInitial(v.storeName),
                          )
                        : _buildInitial(v.storeName),
                  ),
                  const SizedBox(height: 10),
                  // Store Name
                  Text(
                    v.storeName,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFF111827),
                      letterSpacing: -0.2,
                    ),
                  ),
                  const SizedBox(height: 4),
                  // Rating
                  if (v.ratingAverage != null && v.ratingAverage! > 0)
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(
                          Icons.star_rounded,
                          size: 13,
                          color: Colors.amber,
                        ),
                        const SizedBox(width: 3),
                        Text(
                          v.ratingAverage!.toStringAsFixed(1),
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            color: Colors.grey.shade600,
                          ),
                        ),
                        if (v.ratingCount != null && v.ratingCount! > 0) ...[
                          const SizedBox(width: 2),
                          Text(
                            '(${v.ratingCount})',
                            style: TextStyle(
                              fontSize: 9,
                              color: Colors.grey.shade400,
                            ),
                          ),
                        ],
                      ],
                    ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildInitial(String name) {
    return Center(
      child: Text(
        name.isNotEmpty ? name[0].toUpperCase() : '?',
        style: const TextStyle(
          fontSize: 18,
          fontWeight: FontWeight.w900,
          color: _primary,
        ),
      ),
    );
  }
}
