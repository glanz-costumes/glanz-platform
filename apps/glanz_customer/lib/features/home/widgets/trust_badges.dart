import 'package:flutter/material.dart';
import 'package:path_drawing/path_drawing.dart';

/// Trust badges matching web's premium design:
/// 2×2 grid, w-14 h-14 rounded-2xl bg-gray-50 icon containers,
/// custom SVG stroke icons, font-bold text-sm tracking-tight titles,
/// text-[10px] uppercase tracking-wider descriptions.
class TrustBadges extends StatelessWidget {
  const TrustBadges({super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 48),
      color: Colors.white,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: GridView.count(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          crossAxisCount: 2,
          mainAxisSpacing: 32,
          crossAxisSpacing: 48,
          childAspectRatio: 1.0,
          children: const [
            _BadgeItem(
              svgPaths: [
                'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
              ],
              title: 'Secure Payment',
              description: '100% Encrypted',
            ),
            _BadgeItem(
              svgPaths: [
                'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4',
              ],
              title: 'Premium Quality',
              description: 'Curated collection',
            ),
            _BadgeItem(
              svgPaths: [
                'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15',
              ],
              title: 'Easy Returns',
              description: '7 Days Return Policy',
            ),
            _BadgeItem(
              svgPaths: [
                'M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z',
              ],
              title: '24/7 Support',
              description: 'Dedicated assistance',
            ),
          ],
        ),
      ),
    );
  }
}

class _BadgeItem extends StatelessWidget {
  final List<String> svgPaths;
  final String title;
  final String description;

  const _BadgeItem({
    required this.svgPaths,
    required this.title,
    required this.description,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        // w-14 h-14 rounded-2xl bg-gray-50 — matching web exactly
        Container(
          width: 56,
          height: 56,
          decoration: BoxDecoration(
            color: Colors.grey.shade50,
            borderRadius: BorderRadius.circular(16),
          ),
          child: Center(
            child: _SvgStrokeIcon(paths: svgPaths, size: 22),
          ),
        ),
        const SizedBox(height: 16),
        // font-bold text-sm tracking-tight
        Text(
          title,
          textAlign: TextAlign.center,
          style: const TextStyle(
            fontWeight: FontWeight.bold,
            fontSize: 14,
            color: Color(0xFF111827),
            letterSpacing: -0.3,
          ),
        ),
        const SizedBox(height: 4),
        // text-[10px] uppercase tracking-wider font-medium
        Text(
          description.toUpperCase(),
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 10,
            fontWeight: FontWeight.w500,
            color: Colors.grey.shade500,
            letterSpacing: 1.5,
          ),
        ),
      ],
    );
  }
}

/// Renders SVG stroke icons matching web's inline SVGs:
/// viewBox 0 0 24 24, strokeWidth 1.5, round caps/joins, no fill.
class _SvgStrokeIcon extends StatelessWidget {
  final List<String> paths;
  final double size;

  const _SvgStrokeIcon({required this.paths, required this.size});

  @override
  Widget build(BuildContext context) {
    return CustomPaint(
      size: Size(size, size),
      painter: _SvgStrokePainter(paths: paths),
    );
  }
}

class _SvgStrokePainter extends CustomPainter {
  final List<String> paths;

  const _SvgStrokePainter({required this.paths});

  @override
  void paint(Canvas canvas, Size size) {
    final scale = size.width / 24.0;
    canvas.save();
    canvas.scale(scale, scale);

    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.5
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round
      ..color = const Color(0xFF111827);

    for (final d in paths) {
      canvas.drawPath(parseSvgPathData(d), paint);
    }
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
