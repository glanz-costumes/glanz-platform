import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:glanz_admin/core/widgets/app_shell.dart';
import 'package:glanz_admin/core/widgets/placeholder_screen.dart';
import 'package:glanz_admin/features/auth/ui/screens/login_screen.dart';
import 'package:glanz_admin/features/auth/ui/screens/splash_screen.dart';
import 'package:glanz_admin/features/dashboard/ui/screens/dashboard_screen.dart';
import 'package:glanz_admin/features/orders/ui/screens/orders_list_screen.dart';
import 'package:glanz_admin/features/orders/ui/screens/order_details_screen.dart';
import 'package:glanz_admin/features/products/ui/screens/products_screen.dart';
import 'package:glanz_admin/features/vendors/ui/screens/vendors_list_screen.dart';
import 'package:glanz_admin/features/vendors/ui/screens/vendor_details_screen.dart';
import 'package:glanz_admin/features/products/ui/screens/category_details_screen.dart';
import 'package:glanz_admin/features/products/ui/screens/product_details_screen.dart';
import 'package:glanz_admin/features/more/ui/screens/more_screen.dart';
import 'package:glanz_admin/features/team/ui/screens/team_screen.dart';

// Navigation keys for StatefulShellRoute branches
final _rootNavigatorKey = GlobalKey<NavigatorState>();

/// App routes:
/// / (splash), /login — outside shell
/// /dashboard, /orders, /products, /more — inside bottom nav shell
GoRouter createAppRouter() {
  return GoRouter(
    navigatorKey: _rootNavigatorKey,
    initialLocation: '/',
    routes: [
      // Auth routes (no bottom navbar)
      GoRoute(
        path: '/',
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) => const SplashScreen(),
      ),
      GoRoute(
        path: '/login',
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) => const LoginScreen(),
      ),

      // Main app shell with bottom navigation
      StatefulShellRoute.indexedStack(
        builder: (context, state, navigationShell) {
          return AppShell(
            currentIndex: navigationShell.currentIndex,
            onDestinationSelected: (index) {
              navigationShell.goBranch(
                index,
                initialLocation: index == navigationShell.currentIndex,
              );
            },
            child: navigationShell,
          );
        },
        branches: [
          // Tab 0: Dashboard
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/dashboard',
                builder: (context, state) => const DashboardScreen(),
              ),
            ],
          ),
          // Tab 1: Orders
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/orders',
                builder: (context, state) => const OrdersListScreen(),
                routes: [
                  GoRoute(
                    path: ':id',
                    builder: (context, state) {
                      final id = state.pathParameters['id']!;
                      return OrderDetailsScreen(orderId: id);
                    },
                  ),
                ],
              ),
            ],
          ),
          // Tab 2: Products
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/products',
                builder: (context, state) => const ProductsScreen(),
                routes: [
                  GoRoute(
                    path: 'category/:id',
                    builder: (context, state) {
                      final id = state.pathParameters['id']!;
                      return CategoryDetailsScreen(categoryId: id);
                    },
                  ),
                  GoRoute(
                    path: ':id',
                    builder: (context, state) {
                      final id = state.pathParameters['id']!;
                      return ProductDetailsScreen(productId: id);
                    },
                  ),
                ],
              ),
            ],
          ),
          // Tab 3: Vendors
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/vendors',
                builder: (context, state) => const VendorsListScreen(),
                routes: [
                  GoRoute(
                    path: ':id',
                    builder: (context, state) {
                      final id = state.pathParameters['id']!;
                      return VendorDetailsScreen(vendorId: id);
                    },
                  ),
                ],
              ),
            ],
          ),
          // Tab 4: More
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/more',
                builder: (context, state) => const MoreScreen(),
                routes: [
                  GoRoute(
                    path: 'teams',
                    builder: (context, state) => const TeamScreen(),
                  ),
                ],
              ),
            ],
          ),
        ],
      ),
    ],
  );
}
