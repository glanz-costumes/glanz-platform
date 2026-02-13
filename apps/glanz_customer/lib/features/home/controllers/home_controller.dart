import 'dart:convert';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:hive_flutter/hive_flutter.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../data/home_repository.dart';
import '../models/home_models.dart';

/// Provider for the HomeRepository, built from the global Supabase client.
final homeRepositoryProvider = Provider<HomeRepository>((ref) {
  final client = Supabase.instance.client;
  return HomeRepository(client);
});

/// Async state for home page data, backed by Supabase with Hive caching.
class HomeController extends AsyncNotifier<HomeData> {
  @override
  Future<HomeData> build() async {
    // 1. Try to load from cache immediately for "instant" feel
    _loadFromCache();

    // 2. Fetch fresh data from Supabase in the background
    return _fetchFreshData();
  }

  Future<void> _loadFromCache() async {
    try {
      final box = await Hive.openBox('home_cache');
      final cachedJson = box.get('data');
      if (cachedJson != null) {
        final data = HomeData.fromJson(
          jsonDecode(cachedJson) as Map<String, dynamic>,
        );
        state = AsyncData(data);
      }
    } catch (_) {
      // Ignore cache errors
    }
  }

  Future<HomeData> _fetchFreshData() async {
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

      final freshData = HomeData(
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

      // 3. Save to cache for next time
      _saveToCache(freshData);

      return freshData;
    } catch (e, st) {
      // If we already have cached data, don't show an error screen
      if (state.hasValue) {
        return state.value!;
      }
      AsyncError(e, st);
      rethrow;
    }
  }

  Future<void> _saveToCache(HomeData data) async {
    try {
      final box = await Hive.openBox('home_cache');
      await box.put('data', jsonEncode(data.toJson()));
    } catch (_) {
      // Ignore cache errors
    }
  }

  Future<void> refreshHome() async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(_fetchFreshData);
  }
}

/// Global provider for home controller/state.
final homeControllerProvider = AsyncNotifierProvider<HomeController, HomeData>(
  HomeController.new,
);
