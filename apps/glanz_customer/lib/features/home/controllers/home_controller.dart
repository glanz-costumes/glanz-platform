import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../data/home_repository.dart';
import '../models/home_models.dart';

/// Provider for the HomeRepository, built from the global Supabase client.
final homeRepositoryProvider = Provider<HomeRepository>((ref) {
  final client = Supabase.instance.client;
  return HomeRepository(client);
});

/// Async state for home page data, backed by Supabase.
class HomeController extends AsyncNotifier<HomeData> {
  @override
  Future<HomeData> build() async {
    final repo = ref.read(homeRepositoryProvider);

    try {
      final results = await Future.wait([
        repo.getBanners(),
        repo.getNewArrivals(),
        repo.getBestSellers(),
        repo.getPromotions(),
        repo.getFeaturedProducts(),
        repo.getTrendingProducts(),
        repo.getGenderMinPrices(),
        repo.getTopReviews(),
        repo.getFeaturedVendors(),
      ]);

      return HomeData(
        banners: results[0] as List<BannerRow>,
        newArrivals: results[1] as List<ProductWithVariants>,
        bestSellers: results[2] as List<ProductWithVariants>,
        promotions: results[3] as List<PromotionRow>,
        featuredProducts: results[4] as List<ProductWithVariants>,
        trendingProducts: results[5] as List<ProductWithVariants>,
        genderMinPrices: results[6] as Map<String, double>,
        topReviews: results[7] as List<ReviewSummary>,
        featuredVendors: results[8] as List<VendorSummary>,
      );
    } catch (e, st) {
      // Surface errors while keeping the state typed.
      AsyncError(e, st);
      rethrow;
    }
  }

  Future<void> refreshHome() async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(build);
  }
}

/// Global provider for home controller/state.
final homeControllerProvider =
    AsyncNotifierProvider<HomeController, HomeData>(HomeController.new);

