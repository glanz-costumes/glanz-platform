import 'package:flutter/material.dart';

/// Products listing screen.
///
/// This will eventually mirror `/products` and related filters
/// from the web-customer app. For now it serves as a clean
/// MVC entry point and navigation target.
class ProductsScreen extends StatelessWidget {
  const ProductsScreen({super.key});

  static const routeName = '/products';

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Products'),
      ),
      body: const Center(
        child: Text('Products screen (to be implemented)'),
      ),
    );
  }
}

