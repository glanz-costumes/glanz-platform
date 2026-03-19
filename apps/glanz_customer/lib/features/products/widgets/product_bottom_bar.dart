import 'package:flutter/material.dart';

/// Mobile bottom bar matching web layout:
/// [Wishlist] [Add to Bag / Go to Cart] [Buy Now]
class ProductBottomBar extends StatelessWidget {
  const ProductBottomBar({
    super.key,
    required this.onAddToCart,
    required this.onBuyNow,
    this.onGoToCart,
    this.onToggleWishlist,
    this.isWishlisted = false,
    this.isOutOfStock = false,
    this.isInCart = false,
    this.isLoading = false,
  });

  final VoidCallback? onAddToCart;
  final VoidCallback? onBuyNow;
  final VoidCallback? onGoToCart;
  final VoidCallback? onToggleWishlist;
  final bool isWishlisted;
  final bool isOutOfStock;
  final bool isInCart;
  final bool isLoading;

  static const _primary = Color(0xFF2E338E);

  @override
  Widget build(BuildContext context) {
    final bottomPadding = MediaQuery.of(context).padding.bottom;

    return Container(
      padding: EdgeInsets.fromLTRB(12, 12, 12, 12 + bottomPadding),
      decoration: BoxDecoration(
        color: Colors.white,
        border: const Border(
          top: BorderSide(color: Color(0xFFE5E7EB), width: 1),
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.08),
            blurRadius: 30,
            offset: const Offset(0, -8),
          ),
        ],
      ),
      child: Row(
        children: [
          // Wishlist
          Container(
            height: 48,
            width: 48,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(8),
              border: Border.all(
                color: isWishlisted ? _primary : Colors.grey.shade200,
                width: 2,
              ),
              color: isWishlisted
                  ? _primary.withValues(alpha: 0.1)
                  : Colors.white,
            ),
            child: IconButton(
              onPressed: onToggleWishlist,
              padding: EdgeInsets.zero,
              icon: Icon(
                isWishlisted ? Icons.favorite : Icons.favorite_border,
                size: 20,
                color: isWishlisted ? _primary : Colors.grey.shade400,
              ),
            ),
          ),
          const SizedBox(width: 10),

          // Main action buttons
          if (isOutOfStock)
            Expanded(
              child: Container(
                height: 48,
                decoration: BoxDecoration(
                  color: Colors.grey.shade200,
                  borderRadius: BorderRadius.circular(8),
                ),
                alignment: Alignment.center,
                child: Text(
                  'OUT OF STOCK',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: Colors.grey.shade500,
                  ),
                ),
              ),
            )
          else ...[
            // Add to Bag / Go to Cart
            Expanded(
              child: GestureDetector(
                onTap: isLoading ? null : (isInCart ? onGoToCart : onAddToCart),
                child: Container(
                  height: 48,
                  decoration: BoxDecoration(
                    color: isInCart ? Colors.white : _primary,
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(
                      color: _primary,
                      width: isInCart ? 2 : 0,
                    ),
                  ),
                  alignment: Alignment.center,
                  child: Text(
                    isInCart ? 'Go to Cart' : 'Add to Bag',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: isInCart ? _primary : Colors.white,
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 10),
            // Buy Now
            Expanded(
              child: GestureDetector(
                onTap: isLoading ? null : onBuyNow,
                child: Container(
                  height: 48,
                  decoration: BoxDecoration(
                    color: _primary,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  alignment: Alignment.center,
                  child: const Text(
                    'Buy Now',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: Colors.white,
                    ),
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
