import 'package:flutter/material.dart';

/// Segmented chip-style tab bar matching the app design.
/// Syncs with TabController during swipe animations.
class SegmentedTabBar extends StatelessWidget {
  const SegmentedTabBar({
    required this.controller,
    required this.labels,
    this.onTabChanged,
    super.key,
  });

  final TabController controller;
  final List<String> labels;

  /// Called immediately when user taps a tab (before animation).
  /// Use to update app bar or other UI that depends on the selected tab.
  final void Function(int index)? onTabChanged;

  @override
  Widget build(BuildContext context) {
    return Container(
      color: Colors.white,
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
      child: ListenableBuilder(
        listenable: controller.animation ?? controller,
        builder: (context, _) {
          final anim = controller.animation;
          final value = anim?.value ?? controller.index.toDouble();
          // For 2 tabs: use animation so tab updates during swipe
          // For 4+ tabs: use index (animation is 0-1 per transition)
          final effectiveIndex = labels.length == 2
              ? (value >= 0.5 ? 1 : 0)
              : controller.index.clamp(0, labels.length - 1);

          return Container(
            height: 44,
            decoration: BoxDecoration(
              color: const Color(0xFFF1F5F9),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Row(
              children: List.generate(labels.length, (i) {
                return Expanded(
                  child: _SegmentedTab(
                    label: labels[i],
                    isSelected: effectiveIndex == i,
                    onTap: () {
                      if (controller.index != i) {
                        onTabChanged?.call(i);
                        controller.animateTo(i);
                      }
                    },
                  ),
                );
              }),
            ),
          );
        },
      ),
    );
  }
}

class _SegmentedTab extends StatelessWidget {
  const _SegmentedTab({
    required this.label,
    required this.isSelected,
    required this.onTap,
  });

  final String label;
  final bool isSelected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      behavior: HitTestBehavior.opaque,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 250),
        curve: Curves.easeInOut,
        margin: const EdgeInsets.all(4),
        decoration: BoxDecoration(
          color: isSelected ? const Color(0xFF2563EB) : Colors.transparent,
          borderRadius: BorderRadius.circular(8),
          boxShadow: isSelected
              ? [
                  BoxShadow(
                    color: const Color(0xFF2563EB).withValues(alpha: 0.3),
                    blurRadius: 6,
                    offset: const Offset(0, 2),
                  ),
                ]
              : null,
        ),
        alignment: Alignment.center,
        child: Text(
          label,
          style: TextStyle(
            fontSize: 14,
            fontWeight: isSelected ? FontWeight.w600 : FontWeight.w500,
            color: isSelected ? Colors.white : const Color(0xFF64748B),
          ),
          overflow: TextOverflow.ellipsis,
        ),
      ),
    );
  }
}
