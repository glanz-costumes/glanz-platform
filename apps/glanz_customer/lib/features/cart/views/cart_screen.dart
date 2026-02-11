import 'package:flutter/material.dart';

/// Cart screen.
///
/// This will mirror the cart experience from the web-customer
/// app using a Riverpod-backed controller.
class CartScreen extends StatelessWidget {
  const CartScreen({super.key});

  static const routeName = '/cart';

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('My Cart'),
      ),
      body: const Center(
        child: Text('Cart screen (to be implemented)'),
      ),
    );
  }
}

