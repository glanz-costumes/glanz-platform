import 'package:flutter/material.dart';
import 'package:path_drawing/path_drawing.dart';

/// Gender highlight card matching web's `GenderHighlightCard` component:
/// Pastel gradient background with icon circle, "EXPLORE" label,
/// bold italic title, and label badge (TRENDING/PREMIUM/PLAYFUL).
class GenderHighlightCard extends StatelessWidget {
  final String title;
  final String type; // 'male', 'female', 'child'
  final String? label;
  final VoidCallback onTap;

  const GenderHighlightCard({
    super.key,
    required this.title,
    required this.type,
    this.label,
    required this.onTap,
  });

  // Pastel gradient colors matching web
  static const _gradients = {
    'male': [Color(0xFFEFF6FF), Color(0xFFE0E7FF), Color(0xFFEFF6FF)],
    'female': [Color(0xFFFAF5FF), Color(0xFFFDF2F8), Color(0xFFFAF5FF)],
    'child': [Color(0xFFFFFBEB), Color(0xFFFFF7ED), Color(0xFFFFFBEB)],
  };

  @override
  Widget build(BuildContext context) {
    final colors = _gradients[type] ?? _gradients['male']!;

    return GestureDetector(
      onTap: onTap,
      child: AspectRatio(
        aspectRatio: 4 / 5,
        child: Container(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: colors,
            ),
          ),
          clipBehavior: Clip.antiAlias,
          child: Stack(
            children: [
              // Decorative blurred circles matching web
              Positioned(
                top: -20,
                right: -20,
                child: Container(
                  width: 80,
                  height: 80,
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.4),
                    shape: BoxShape.circle,
                  ),
                ),
              ),
              Positioned(
                bottom: -16,
                left: -16,
                child: Container(
                  width: 60,
                  height: 60,
                  decoration: BoxDecoration(
                    color: Colors.grey.shade200.withValues(alpha: 0.2),
                    shape: BoxShape.circle,
                  ),
                ),
              ),

              // Content centered
              Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    // Icon circle: w-10 h-10 bg-white/60 rounded-full
                    Container(
                      width: 40,
                      height: 40,
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.6),
                        shape: BoxShape.circle,
                        border: Border.all(color: Colors.white),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.06),
                            blurRadius: 12,
                            offset: const Offset(0, 4),
                          ),
                        ],
                      ),
                      child: Center(child: _LucideIcon(type: type, size: 20)),
                    ),
                    const SizedBox(height: 8),

                    // "EXPLORE" — text-[7px] font-black tracking-[0.2em]
                    Text(
                      'EXPLORE',
                      style: TextStyle(
                        fontSize: 7,
                        fontWeight: FontWeight.w900,
                        color: Colors.grey.shade400,
                        letterSpacing: 3.0,
                      ),
                    ),
                    const SizedBox(height: 2),

                    // Title — text-sm font-black italic tracking-tighter uppercase
                    Text(
                      title.toUpperCase(),
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w900,
                        fontStyle: FontStyle.italic,
                        color: Color(0xFF111827),
                        letterSpacing: -0.5,
                        height: 1.1,
                      ),
                    ),

                    // Label badge
                    if (label != null) ...[
                      const SizedBox(height: 8),
                      Transform.rotate(
                        angle:
                            -0.02, // Slight rotation matching web's -rotate-1
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 3,
                          ),
                          decoration: BoxDecoration(
                            color: const Color(0xFF111827),
                            borderRadius: BorderRadius.circular(100),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withValues(alpha: 0.15),
                                blurRadius: 6,
                                offset: const Offset(0, 2),
                              ),
                            ],
                          ),
                          child: Text(
                            label!,
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 7,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 2.0,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              ),

              // Subtle inner border matching web
              Positioned.fill(
                child: Container(
                  margin: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(
                      color: Colors.white.withValues(alpha: 0.05),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Renders exact Lucide icons (tuxedo, dress, baby) using their original
/// SVG path data from @lucide/lab and lucide-react.
class _LucideIcon extends StatelessWidget {
  final String type;
  final double size;

  const _LucideIcon({required this.type, required this.size});

  @override
  Widget build(BuildContext context) {
    return CustomPaint(
      size: Size(size, size),
      painter: _LucideIconPainter(type: type),
    );
  }
}

class _LucideIconPainter extends CustomPainter {
  final String type;

  _LucideIconPainter({required this.type});

  // Exact SVG paths from lucide
  static const _tuxedoPaths = [
    'M10 3v2l4-2v2Z',
    'M18 3h1a2 2 0 0 1 1.7 3A5270.5 5270.5 0 0 0 12 21S6.8 12 3.3 6A2 2 0 0 1 5 3h1',
    'M12 9h.01',
    'M12 13h.01',
    'M21 5v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5',
  ];

  static const _dressPaths = [
    'M16 2v3a5.14 5.14 0 0 1 .7 4.8l-.2.5a7.64 7.64 0 0 0 .4 6.3C17.7 17.9 19 20 19 20s-3.1 2-7 2-7-2-7-2 1.3-2.1 2.1-3.5a7.64 7.64 0 0 0 .4-6.2l-.2-.5A5.66 5.66 0 0 1 8 5V2',
    'M16 5c-1.8 0-3.3 1-4 2.5C11.3 6 9.8 5 8 5',
  ];

  static const _babyPaths = [
    'M9 12h.01',
    'M15 12h.01',
    'M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5',
    'M19 6.3a9 9 0 0 1 1.8 3.9 2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1',
  ];

  @override
  void paint(Canvas canvas, Size size) {
    final scale = size.width / 24.0;
    canvas.scale(scale, scale);

    final paint = Paint()
      ..color = const Color(0xFF111827)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.5
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;

    final paths = switch (type) {
      'male' => _tuxedoPaths,
      'female' => _dressPaths,
      'child' => _babyPaths,
      _ => _babyPaths,
    };

    for (final pathData in paths) {
      final path = parseSvgPathData(pathData);
      canvas.drawPath(path, paint);
    }
  }

  @override
  bool shouldRepaint(covariant _LucideIconPainter oldDelegate) =>
      type != oldDelegate.type;
}
