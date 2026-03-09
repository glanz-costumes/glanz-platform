import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';

import '../../home/models/home_models.dart';

/// Color name → hex code mapping (matches web's color-utils.ts)
const _colorMap = <String, Color>{
  'red': Color(0xFFEF4444),
  'blue': Color(0xFF3B82F6),
  'green': Color(0xFF10B981),
  'yellow': Color(0xFFF59E0B),
  'orange': Color(0xFFF97316),
  'purple': Color(0xFF8B5CF6),
  'pink': Color(0xFFEC4899),
  'black': Color(0xFF111827),
  'white': Color(0xFFFFFFFF),
  'gray': Color(0xFF6B7280),
  'grey': Color(0xFF6B7280),
  'brown': Color(0xFF92400E),
  'beige': Color(0xFFF5F5DC),
  'navy': Color(0xFF1E3A8A),
  'maroon': Color(0xFF991B1B),
  'teal': Color(0xFF14B8A6),
  'cyan': Color(0xFF06B6D4),
  'lime': Color(0xFF84CC16),
  'indigo': Color(0xFF6366F1),
  'violet': Color(0xFF7C3AED),
  'magenta': Color(0xFFD946EF),
  'amber': Color(0xFFF59E0B),
  'emerald': Color(0xFF10B981),
  'rose': Color(0xFFF43F5E),
  'sky': Color(0xFF0EA5E9),
  'slate': Color(0xFF64748B),
  'gold': Color(0xFFD97706),
  'silver': Color(0xFF9CA3AF),
  'cream': Color(0xFFFEF3C7),
  'charcoal': Color(0xFF374151),
  'burgundy': Color(0xFF7F1D1D),
  'wine': Color(0xFF991B1B),
  'coral': Color(0xFFF87171),
  'salmon': Color(0xFFFB7185),
  'mint': Color(0xFF6EE7B7),
  'turquoise': Color(0xFF14B8A6),
  'lavender': Color(0xFFC4B5FD),
  'olive': Color(0xFF65A30D),
  'khaki': Color(0xFFA3A3A3),
  'coffee': Color(0xFF78350F),
  'chocolate': Color(0xFF92400E),
  'ivory': Color(0xFFFFFBEB),
  'pearl': Color(0xFFF5F5F0),
  'default': Color(0xFF111827),
};

Color _getColorCode(String? name) {
  if (name == null) return const Color(0xFF111827);
  final normalized = name.toLowerCase().trim();
  if (_colorMap.containsKey(normalized)) return _colorMap[normalized]!;
  // partial match
  for (final word in normalized.split(RegExp(r'\s+'))) {
    if (_colorMap.containsKey(word)) return _colorMap[word]!;
  }
  return const Color(0xFF111827);
}

/// A variant selector matching the web's separated Color / Size / Style / Material layout.
class VariantSelector extends StatelessWidget {
  const VariantSelector({
    super.key,
    required this.variants,
    required this.selectedVariant,
    required this.onVariantChanged,
    required this.productColors,
    this.productImage,
  });

  final List<ProductVariant> variants;
  final ProductVariant? selectedVariant;
  final ValueChanged<ProductVariant> onVariantChanged;
  final List<ProductColor> productColors;
  final String? productImage;

  static const _primary = Color(0xFF2E338E);

  @override
  Widget build(BuildContext context) {
    // Group by attributes
    final colorGroups = <String, List<ProductVariant>>{};
    final sizeSet = <String>{};
    final styleSet = <String>{};
    final materialSet = <String>{};

    for (final v in variants) {
      final color = v.color ?? 'Default';
      colorGroups.putIfAbsent(color, () => []).add(v);
      sizeSet.add(v.size ?? 'One Size');
      if (v.style != null && v.style!.isNotEmpty) styleSet.add(v.style!);
      if (v.material != null && v.material!.isNotEmpty) {
        materialSet.add(v.material!);
      }
    }

    final shouldShowColors =
        !(colorGroups.length == 1 && colorGroups.containsKey('Default'));
    final sizes = sizeSet.toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // COLOR SELECTOR
        if (shouldShowColors) ...[
          _buildLabel('Color', selectedVariant?.color ?? 'Default'),
          const SizedBox(height: 12),
          _buildColorSelector(colorGroups),
          const SizedBox(height: 20),
        ],

        // SIZE SELECTOR
        _buildLabel('Size', selectedVariant?.size ?? 'One Size'),
        const SizedBox(height: 12),
        _buildSizeSelector(sizes),

        // STYLE SELECTOR
        if (styleSet.isNotEmpty) ...[
          const SizedBox(height: 20),
          _buildLabel('Style', selectedVariant?.style ?? 'N/A'),
          const SizedBox(height: 12),
          _buildChipSelector(
            options: styleSet.toList(),
            selectedValue: selectedVariant?.style,
            onSelect: (style) => _findAndSelect(
              color: selectedVariant?.color,
              size: selectedVariant?.size,
              style: style,
              material: selectedVariant?.material,
            ),
          ),
        ],

        // MATERIAL SELECTOR
        if (materialSet.isNotEmpty) ...[
          const SizedBox(height: 20),
          _buildLabel('Material', selectedVariant?.material ?? 'N/A'),
          const SizedBox(height: 12),
          _buildChipSelector(
            options: materialSet.toList(),
            selectedValue: selectedVariant?.material,
            onSelect: (material) => _findAndSelect(
              color: selectedVariant?.color,
              size: selectedVariant?.size,
              style: selectedVariant?.style,
              material: material,
            ),
          ),
        ],
      ],
    );
  }

  Widget _buildLabel(String attribute, String value) {
    return RichText(
      text: TextSpan(
        style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
        children: [
          TextSpan(
            text: '${attribute.toUpperCase()}: ',
            style: const TextStyle(
              color: Color(0xFF111827),
              letterSpacing: 1.0,
            ),
          ),
          TextSpan(
            text: value,
            style: const TextStyle(
              color: _primary,
              fontWeight: FontWeight.w400,
            ),
          ),
        ],
      ),
    );
  }

  // ---------- COLOR SELECTOR ----------
  Widget _buildColorSelector(Map<String, List<ProductVariant>> colorGroups) {
    return Wrap(
      spacing: 10,
      runSpacing: 10,
      children: colorGroups.entries.map((entry) {
        final colorName = entry.key;
        final isSelected = (selectedVariant?.color ?? 'Default') == colorName;

        // Check if ANY variant of this color is in stock
        final isColorAvailable = variants.any(
          (v) =>
              (v.color ?? 'Default') == colorName &&
              v.stockQuantity > 0 &&
              v.isAvailable,
        );

        // Try to get image for this color from productColors
        String? colorImage;
        final productColor = productColors.cast<ProductColor?>().firstWhere(
          (c) => c!.colorName.toLowerCase() == colorName.toLowerCase(),
          orElse: () => null,
        );
        if (productColor != null) {
          colorImage = productColor.primaryImageUrl;
        }
        // Fallback: variant image
        colorImage ??= entry.value
            .cast<ProductVariant?>()
            .firstWhere((v) => v!.imageUrl != null, orElse: () => null)
            ?.imageUrl;
        colorImage ??= productImage;

        final hasImage = colorImage != null && colorImage.isNotEmpty;

        return GestureDetector(
          onTap: () => _findAndSelect(
            color: colorName,
            size: selectedVariant?.size,
            style: selectedVariant?.style,
            material: selectedVariant?.material,
          ),
          child: Stack(
            children: [
              Opacity(
                opacity: isColorAvailable ? 1.0 : 0.4,
                child: hasImage
                    ? _buildImageColorChip(colorImage, colorName, isSelected)
                    : _buildCircleColorChip(colorName, isSelected),
              ),
              if (!isColorAvailable)
                Positioned.fill(
                  child: Center(
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 4,
                        vertical: 2,
                      ),
                      decoration: BoxDecoration(
                        color: Colors.black54,
                        borderRadius: BorderRadius.circular(4),
                      ),
                      child: const Text(
                        'SOLD OUT',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 8,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        );
      }).toList(),
    );
  }

  Widget _buildImageColorChip(
    String imageUrl,
    String colorName,
    bool isSelected,
  ) {
    return Container(
      width: 64,
      height: 64,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(8),
        border: Border.all(
          color: isSelected ? _primary : Colors.grey.shade200,
          width: 2,
        ),
        boxShadow: isSelected
            ? [
                BoxShadow(
                  color: _primary.withValues(alpha: 0.3),
                  blurRadius: 0,
                  spreadRadius: 2,
                ),
              ]
            : null,
      ),
      child: Container(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(6),
          border: Border.all(
            color: isSelected ? Colors.white : Colors.transparent,
            width: isSelected ? 2 : 0,
          ),
        ),
        clipBehavior: Clip.antiAlias,
        child: Stack(
          fit: StackFit.expand,
          children: [
            CachedNetworkImage(imageUrl: imageUrl, fit: BoxFit.cover),
            if (isSelected)
              Container(
                color: _primary.withValues(alpha: 0.2),
                child: Center(
                  child: Container(
                    width: 20,
                    height: 20,
                    decoration: BoxDecoration(
                      color: _primary,
                      shape: BoxShape.circle,
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.2),
                          blurRadius: 4,
                        ),
                      ],
                    ),
                    child: const Icon(
                      Icons.check,
                      color: Colors.white,
                      size: 12,
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildCircleColorChip(String colorName, bool isSelected) {
    final color = _getColorCode(colorName);
    final isWhiteish = color.computeLuminance() > 0.85;
    return SizedBox(
      width: 52,
      height: 52,
      child: Stack(
        alignment: Alignment.center,
        children: [
          // Ring offset effect (white gap between ring and circle)
          if (isSelected)
            Container(
              width: 52,
              height: 52,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                border: Border.all(color: _primary, width: 2),
              ),
            ),
          // Color circle
          Container(
            width: isSelected ? 42 : 48,
            height: isSelected ? 42 : 48,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: color,
              border: Border.all(
                color: isWhiteish
                    ? Colors.black.withValues(alpha: 0.05)
                    : Colors.transparent,
                width: 1,
              ),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.08),
                  blurRadius: 2,
                  offset: const Offset(0, 1),
                ),
              ],
            ),
          ),
          // Checkmark at top-right
          if (isSelected)
            Positioned(
              top: 0,
              right: 0,
              child: Container(
                width: 20,
                height: 20,
                decoration: BoxDecoration(
                  color: _primary,
                  shape: BoxShape.circle,
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.2),
                      blurRadius: 4,
                    ),
                  ],
                ),
                child: const Icon(Icons.check, color: Colors.white, size: 12),
              ),
            ),
        ],
      ),
    );
  }

  // ---------- SIZE SELECTOR ----------
  Widget _buildSizeSelector(List<String> sizes) {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        children: [
          for (int i = 0; i < sizes.length; i++) ...[
            if (i > 0) const SizedBox(width: 8),
            _buildSizeChip(sizes[i]),
          ],
        ],
      ),
    );
  }

  Widget _buildSizeChip(String size) {
    final isSelected = (selectedVariant?.size ?? 'One Size') == size;
    final available = _isOptionAvailable(
      selectedVariant?.color,
      size,
      selectedVariant?.style,
      selectedVariant?.material,
    );

    return GestureDetector(
      onTap: available
          ? () => _findAndSelect(
              color: selectedVariant?.color,
              size: size,
              style: selectedVariant?.style,
              material: selectedVariant?.material,
            )
          : null,
      child: Stack(
        children: [
          Container(
            constraints: const BoxConstraints(minWidth: 56),
            height: 40,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(8),
              color: isSelected
                  ? _primary.withValues(alpha: 0.05)
                  : (available ? Colors.white : Colors.grey.shade50),
              border: Border.all(
                color: isSelected
                    ? _primary
                    : (available ? Colors.grey.shade200 : Colors.grey.shade100),
                width: 2,
              ),
              boxShadow: isSelected
                  ? [
                      BoxShadow(
                        color: _primary.withValues(alpha: 0.15),
                        blurRadius: 0,
                        spreadRadius: 1,
                      ),
                    ]
                  : null,
            ),
            alignment: Alignment.center,
            child: Text(
              size.toUpperCase(),
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w700,
                letterSpacing: 1.0,
                color: isSelected
                    ? _primary
                    : (available ? Colors.grey.shade700 : Colors.grey.shade300),
                decoration: available ? null : TextDecoration.lineThrough,
              ),
            ),
          ),
          if (!available)
            Positioned.fill(
              child: CustomPaint(
                painter: _DiagonalLinePainter(color: Colors.grey.shade300),
              ),
            ),
        ],
      ),
    );
  }

  // ---------- GENERIC CHIP SELECTOR (Style / Material) ----------
  Widget _buildChipSelector({
    required List<String> options,
    required String? selectedValue,
    required ValueChanged<String> onSelect,
  }) {
    return Wrap(
      spacing: 8,
      runSpacing: 8,
      children: options.map((option) {
        final isSelected = selectedValue == option;
        return GestureDetector(
          onTap: () => onSelect(option),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(8),
              color: isSelected
                  ? _primary.withValues(alpha: 0.1)
                  : Colors.white,
              border: Border.all(
                color: isSelected ? _primary : Colors.grey.shade100,
                width: 2,
              ),
            ),
            child: Text(
              option,
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w500,
                color: isSelected ? _primary : Colors.grey.shade700,
              ),
            ),
          ),
        );
      }).toList(),
    );
  }

  // ---------- HELPERS ----------
  bool _isOptionAvailable(
    String? color,
    String? size,
    String? style,
    String? material,
  ) {
    return variants.any(
      (v) =>
          (color == null || v.color == color) &&
          (size == null || v.size == size) &&
          (style == null || v.style == style) &&
          (material == null || v.material == material) &&
          v.isAvailable &&
          v.stockQuantity > 0,
    );
  }

  /// Smart matching: try best match first, then fallback
  void _findAndSelect({
    String? color,
    String? size,
    String? style,
    String? material,
  }) {
    // Exact match
    var match = variants.cast<ProductVariant?>().firstWhere(
      (v) =>
          (color == null || v!.color == color) &&
          (size == null || v!.size == size) &&
          (style == null || v!.style == style) &&
          (material == null || v!.material == material),
      orElse: () => null,
    );

    // Fallback: same color + size
    match ??= variants.cast<ProductVariant?>().firstWhere(
      (v) =>
          (color == null || v!.color == color) &&
          (size == null || v!.size == size),
      orElse: () => null,
    );

    // Fallback: same color, any in-stock variant
    match ??= variants.cast<ProductVariant?>().firstWhere(
      (v) =>
          (color == null || v!.color == color) &&
          v!.isAvailable &&
          v.stockQuantity > 0,
      orElse: () => null,
    );

    // Fallback: same color, any variant
    match ??= variants.cast<ProductVariant?>().firstWhere(
      (v) => color == null || v!.color == color,
      orElse: () => null,
    );

    if (match != null) {
      onVariantChanged(match);
    }
  }
}

class _DiagonalLinePainter extends CustomPainter {
  final Color color;
  _DiagonalLinePainter({required this.color});

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..strokeWidth = 1.5
      ..style = PaintingStyle.stroke;

    canvas.drawLine(const Offset(0, 0), Offset(size.width, size.height), paint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
