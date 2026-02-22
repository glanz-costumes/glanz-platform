import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../features/account/views/account_screen.dart';
import '../../features/account/views/profile_screen.dart';
import '../../features/account/views/settings_screen.dart';
import '../../features/address/views/addresses_screen.dart';
import '../../features/auth/controllers/auth_controller.dart';
import '../../features/auth/views/forgot_password_screen.dart';
import '../../features/auth/views/reset_password_screen.dart';
import '../../features/auth/views/sign_in_screen.dart';
import '../../features/auth/views/sign_up_screen.dart';
import '../../features/auth/views/verify_email_screen.dart';
import '../../features/cart/views/cart_screen.dart';
import '../../features/categories/views/category_screen.dart';
import '../../features/checkout/views/checkout_screen.dart';
import '../../features/checkout/views/order_confirmation_screen.dart';
import '../../features/home/models/home_models.dart';
import '../../features/home/views/home_screen.dart';
import '../../features/orders/models/order_detail_models.dart';
import '../../features/orders/views/order_detail_screen.dart';
import '../../features/orders/views/orders_screen.dart';
import '../../features/orders/views/return_request_screen.dart';
import '../../features/products/views/product_detail_by_slug_screen.dart';
import '../../features/products/views/product_detail_screen.dart';
import '../../features/products/views/products_screen.dart';
import '../../features/products/views/vendor_store_screen.dart';
import '../../features/search/views/search_screen.dart';
import '../../features/static_pages/views/about_screen.dart';
import '../../features/static_pages/views/cancellation_refund_screen.dart';
import '../../features/static_pages/views/contact_screen.dart';
import '../../features/static_pages/views/faq_screen.dart';
import '../../features/static_pages/views/privacy_policy_screen.dart';
import '../../features/static_pages/views/shipping_policy_screen.dart';
import '../../features/static_pages/views/terms_screen.dart';
import '../../features/wishlist/views/wishlist_screen.dart';
import '../widgets/scaffold_with_navbar.dart';

final _rootNavigatorKey = GlobalKey<NavigatorState>();
final _shellNavigatorHomeKey = GlobalKey<NavigatorState>(
  debugLabel: 'shellHome',
);
final _shellNavigatorCategoryKey = GlobalKey<NavigatorState>(
  debugLabel: 'shellCategory',
);
final _shellNavigatorWishlistKey = GlobalKey<NavigatorState>(
  debugLabel: 'shellWishlist',
);
final _shellNavigatorCartKey = GlobalKey<NavigatorState>(
  debugLabel: 'shellCart',
);
final _shellNavigatorAccountKey = GlobalKey<NavigatorState>(
  debugLabel: 'shellAccount',
);

/// A [Listenable] that notifies [GoRouter] when the [authControllerProvider] changes.
/// This prevents [GoRouter] from being recreated by Riverpod while still triggering redirects.
class RouterListenable extends ChangeNotifier {
  RouterListenable(Ref ref) {
    _subscription = ref.listen(authControllerProvider, (previous, next) {
      if (previous?.value != next.value) {
        notifyListeners();
      }
    });
  }

  late final ProviderSubscription _subscription;

  @override
  void dispose() {
    _subscription.close();
    super.dispose();
  }
}

final appRouterProvider = Provider<GoRouter>((ref) {
  final listenable = RouterListenable(ref);
  ref.onDispose(() => listenable.dispose());

  return GoRouter(
    navigatorKey: _rootNavigatorKey,
    initialLocation: '/',
    refreshListenable: listenable,
    redirect: (context, state) {
      final authState = ref.read(authControllerProvider);
      final isLoggedIn = authState.value != null;
      final isAuthRoute = state.uri.path.startsWith('/auth');

      final isProtectedRoute =
          state.uri.path.startsWith('/checkout') ||
          state.uri.path.startsWith('/account') ||
          state.uri.path.startsWith('/orders') ||
          state.uri.path.startsWith('/order-detail') ||
          state.uri.path.startsWith('/addresses') ||
          state.uri.path.startsWith('/profile') ||
          state.uri.path.startsWith('/settings') ||
          (state.uri.path.startsWith('/wishlist') &&
              state.uri.path != '/wishlist');

      if (isProtectedRoute && !isLoggedIn) {
        return '/auth/sign-in';
      }

      if (isAuthRoute && isLoggedIn) {
        return '/';
      }

      return null;
    },
    routes: [
      // Shell Route (Bottom Nav)
      StatefulShellRoute.indexedStack(
        builder: (context, state, navigationShell) {
          return ScaffoldWithNavBar(navigationShell: navigationShell);
        },
        branches: [
          // Branch 0: Home
          StatefulShellBranch(
            navigatorKey: _shellNavigatorHomeKey,
            routes: [
              GoRoute(
                path: '/',
                builder: (context, state) => const HomeScreen(),
              ),
            ],
          ),
          // Branch 1: Category
          StatefulShellBranch(
            navigatorKey: _shellNavigatorCategoryKey,
            routes: [
              GoRoute(
                path: '/categories',
                name: CategoryScreen.routeName,
                builder: (context, state) => const CategoryScreen(),
                routes: [
                  GoRoute(
                    path: 'products', // /categories/products
                    name: ProductsScreen.routeName,
                    builder: (context, state) => const ProductsScreen(),
                    routes: [
                      GoRoute(
                        path: 'detail',
                        name: ProductDetailScreen.routeName,
                        parentNavigatorKey: _rootNavigatorKey,
                        builder: (context, state) {
                          if (state.extra is Map<String, dynamic>) {
                            final extra = state.extra as Map<String, dynamic>;
                            return ProductDetailScreen(
                              product: extra['product'] as ProductWithVariants,
                              initialColorId:
                                  extra['initialColorId'] as String?,
                              initialVariantId:
                                  extra['initialVariantId'] as String?,
                            );
                          }
                          final product = state.extra as ProductWithVariants;
                          return ProductDetailScreen(product: product);
                        },
                      ),
                    ],
                  ),
                ],
              ),
            ],
          ),
          // Branch 2: Wishlist
          StatefulShellBranch(
            navigatorKey: _shellNavigatorWishlistKey,
            routes: [
              GoRoute(
                path: '/wishlist',
                name: WishlistScreen.routeName,
                builder: (context, state) => const WishlistScreen(),
              ),
            ],
          ),
          // Branch 3: Cart
          StatefulShellBranch(
            navigatorKey: _shellNavigatorCartKey,
            routes: [
              GoRoute(
                path: '/cart',
                name: CartScreen.routeName,
                builder: (context, state) => const CartScreen(),
                routes: [
                  GoRoute(
                    path: 'checkout',
                    name: CheckoutScreen.routeName,
                    parentNavigatorKey: _rootNavigatorKey,
                    builder: (context, state) => const CheckoutScreen(),
                  ),
                ],
              ),
            ],
          ),
          // Branch 4: Account
          StatefulShellBranch(
            navigatorKey: _shellNavigatorAccountKey,
            routes: [
              GoRoute(
                path: '/account',
                name: AccountScreen.routeName,
                builder: (context, state) => const AccountScreen(),
              ),
            ],
          ),
        ],
      ),

      // Deep-link: product by slug (no extra needed)
      GoRoute(
        path: '/product/:slug',
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) {
          final slug = state.pathParameters['slug']!;
          final colorId = state.uri.queryParameters['color'];
          final variantId = state.uri.queryParameters['variant'];
          return ProductDetailBySlugScreen(
            slug: slug,
            initialColorId: colorId,
            initialVariantId: variantId,
          );
        },
      ),

      // Vendor Store (full-screen, no bottom nav)
      GoRoute(
        path: '/vendor-store',
        name: VendorStoreScreen.routeName,
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) {
          final extra = state.extra as Map<String, dynamic>;
          return VendorStoreScreen(
            vendorId: extra['vendorId'] as String,
            vendorName: (extra['vendorName'] as String?) ?? 'Store',
          );
        },
      ),

      // Orders (full-screen, no bottom nav)
      GoRoute(
        path: '/orders',
        name: OrdersScreen.routeName,
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) => const OrdersScreen(),
      ),

      // Order Detail (full-screen, no bottom nav)
      GoRoute(
        path: '/order-detail/:orderId',
        name: OrderDetailScreen.routeName,
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) {
          final orderId = state.pathParameters['orderId']!;
          return OrderDetailScreen(orderId: orderId);
        },
      ),

      // Return/Exchange Request (full-screen, no bottom nav)
      GoRoute(
        path: '/return-request',
        name: ReturnRequestScreen.routeName,
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) {
          final order = state.extra as OrderDetail;
          return ReturnRequestScreen(order: order);
        },
      ),

      // Addresses (full-screen, no bottom nav)
      GoRoute(
        path: '/addresses',
        name: AddressesScreen.routeName,
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) => const AddressesScreen(),
      ),

      // Profile (full-screen, no bottom nav)
      GoRoute(
        path: '/profile',
        name: ProfileScreen.routeName,
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) => const ProfileScreen(),
      ),

      // Search (full-screen, no bottom nav)
      GoRoute(
        path: '/search',
        name: SearchScreen.routeName,
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) => const SearchScreen(),
      ),

      // Products accessed from search / outside the shell
      GoRoute(
        path: '/search-products',
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) => const ProductsScreen(),
      ),

      // About (full-screen, no bottom nav)
      GoRoute(
        path: '/about',
        name: AboutScreen.routeName,
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) => const AboutScreen(),
      ),

      // Contact (full-screen, no bottom nav)
      GoRoute(
        path: '/contact',
        name: ContactScreen.routeName,
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) => const ContactScreen(),
      ),

      // FAQ (full-screen, no bottom nav)
      GoRoute(
        path: '/faq',
        name: FaqScreen.routeName,
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) => const FaqScreen(),
      ),

      // Settings (full-screen, no bottom nav)
      GoRoute(
        path: '/settings',
        name: SettingsScreen.routeName,
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) => const SettingsScreen(),
      ),

      // Order Confirmation (full-screen, no bottom nav)
      GoRoute(
        path: '/order-confirmation',
        name: OrderConfirmationScreen.routeName,
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) {
          final extra = state.extra as Map<String, dynamic>;
          return OrderConfirmationScreen(
            orderId: extra['orderId'] as String,
            orderNumber: extra['orderNumber'] as String?,
            paymentMethod: extra['paymentMethod'] as String?,
          );
        },
      ),

      // Terms & Conditions (full-screen, no bottom nav)
      GoRoute(
        path: '/terms',
        name: TermsScreen.routeName,
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) => const TermsScreen(),
      ),

      // Shipping Policy (full-screen, no bottom nav)
      GoRoute(
        path: '/shipping-policy',
        name: ShippingPolicyScreen.routeName,
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) => const ShippingPolicyScreen(),
      ),

      // Cancellation & Refund (full-screen, no bottom nav)
      GoRoute(
        path: '/cancellation-refund',
        name: CancellationRefundScreen.routeName,
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) => const CancellationRefundScreen(),
      ),

      // Privacy Policy (full-screen, no bottom nav)
      GoRoute(
        path: '/privacy-policy',
        name: PrivacyPolicyScreen.routeName,
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) => const PrivacyPolicyScreen(),
      ),

      GoRoute(
        path: '/auth',
        redirect: (context, state) {
          if (state.uri.path == '/auth') return '/auth/sign-in';
          return null;
        },
        routes: [
          GoRoute(
            path: 'sign-in',
            name: SignInScreen.routeName,
            builder: (context, state) => const SignInScreen(),
          ),
          GoRoute(
            path: 'sign-up',
            name: SignUpScreen.routeName,
            builder: (context, state) => const SignUpScreen(),
          ),
          GoRoute(
            path: 'forgot-password',
            name: ForgotPasswordScreen.routeName,
            builder: (context, state) => const ForgotPasswordScreen(),
          ),
          GoRoute(
            path: 'reset-password',
            name: ResetPasswordScreen.routeName,
            builder: (context, state) => const ResetPasswordScreen(),
          ),
          GoRoute(
            path: 'verify-email',
            name: VerifyEmailScreen.routeName,
            builder: (context, state) => const VerifyEmailScreen(),
          ),
        ],
      ),
    ],
  );
});
