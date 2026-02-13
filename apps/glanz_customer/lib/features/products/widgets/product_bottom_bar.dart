import 'package:flutter/material.dart';

class ProductBottomBar extends StatelessWidget {
  const ProductBottomBar({
    super.key,
    required this.price,
    required this.onAddToCart,
    required this.onBuyNow,
    this.onToggleWishlist,
    this.isWishlisted = false,
    this.isOutOfStock = false,
    this.isLoading = false,
  });

  final double price;
  final VoidCallback? onAddToCart;
  final VoidCallback? onBuyNow;
  final VoidCallback? onToggleWishlist;
  final bool isWishlisted;
  final bool isOutOfStock;
  final bool isLoading;

  @override
  Widget build(BuildContext context) {
    // Add safe area padding for bottom
    final bottomPadding = MediaQuery.of(context).padding.bottom;

    return Container(
      padding: EdgeInsets.fromLTRB(16, 12, 16, 12 + bottomPadding),
      decoration: BoxDecoration(
        color: Colors.white,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.05),
            blurRadius: 10,
            offset: const Offset(0, -4),
          ),
        ],
      ),
      child: Row(
        children: [
          // Wishlist Button
          Container(
            decoration: BoxDecoration(
              border: Border.all(color: Colors.grey.shade300),
              borderRadius: BorderRadius.circular(12),
            ),
            child: IconButton(
              onPressed: onToggleWishlist,
              icon: Icon(
                isWishlisted ? Icons.favorite : Icons.favorite_border,
                color: isWishlisted ? Colors.red : Colors.black,
              ),
              tooltip: 'Add to Wishlist',
            ),
          ),
          const SizedBox(width: 12),

          // Action Buttons
          Expanded(
            child: isOutOfStock
                ? FilledButton(
                    onPressed: null,
                    style: FilledButton.styleFrom(
                      backgroundColor: Colors.grey.shade300,
                      disabledBackgroundColor: Colors.grey.shade300,
                      padding: const EdgeInsets.symmetric(vertical: 16),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                    child: const Text(
                      'OUT OF STOCK',
                      style: TextStyle(color: Colors.white),
                    ),
                  )
                : Row(
                    children: [
                      // Add to Cart
                      Expanded(
                        child: OutlinedButton(
                          onPressed: isLoading ? null : onAddToCart,
                          style: OutlinedButton.styleFrom(
                            padding: const EdgeInsets.symmetric(vertical: 16),
                            side: BorderSide(
                              color: Theme.of(context).primaryColor,
                            ),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                          ),
                          child: Text(
                            'ADD TO CART',
                            style: TextStyle(
                              fontWeight: FontWeight.bold,
                              color: Theme.of(context).primaryColor,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      // Buy Now
                      Expanded(
                        child: FilledButton(
                          onPressed: isLoading ? null : onBuyNow,
                          style: FilledButton.styleFrom(
                            padding: const EdgeInsets.symmetric(vertical: 16),
                            backgroundColor: Theme.of(context).primaryColor,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                          ),
                          child: const Text(
                            'BUY NOW',
                            style: TextStyle(fontWeight: FontWeight.bold),
                          ),
                        ),
                      ),
                    ],
                  ),
          ),
        ],
      ),
    );
  }
}
