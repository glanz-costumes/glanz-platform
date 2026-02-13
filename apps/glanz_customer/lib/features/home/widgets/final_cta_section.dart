import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../categories/views/category_screen.dart';
import '../../products/views/products_screen.dart';

class FinalCTASection extends StatelessWidget {
  const FinalCTASection({super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 48),
      color: Colors.white,
      child: Column(
        children: [
          const Text(
            'Find the Perfect Look for Your Next Big Event',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 32,
              fontWeight: FontWeight.bold,
              height: 1.2,
            ),
          ),
          const SizedBox(height: 40),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              onPressed: () => context.go(ProductsScreen.routeName),
              style: ElevatedButton.styleFrom(
                backgroundColor: Theme.of(context).primaryColor,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 18),
                shape: const StadiumBorder(),
                elevation: 4,
                shadowColor: Theme.of(
                  context,
                ).primaryColor.withValues(alpha: 0.4),
              ),
              child: const Text(
                'BROWSE ALL PRODUCTS',
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  letterSpacing: 1.2,
                ),
              ),
            ),
          ),
          const SizedBox(height: 16),
          SizedBox(
            width: double.infinity,
            child: OutlinedButton(
              onPressed: () => context.go(CategoryScreen.routeName),
              style: OutlinedButton.styleFrom(
                foregroundColor: Colors.black,
                padding: const EdgeInsets.symmetric(vertical: 18),
                shape: const StadiumBorder(),
                side: BorderSide(color: Colors.grey.shade300),
              ),
              child: const Text(
                'SHOP BY CATEGORY',
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  letterSpacing: 1.2,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
