import '../../../core/api/vendor_api_client.dart';
import '../models/analytics_models.dart';

/// Repository for vendor analytics backed by the Next.js vendor API.
/// Mirrors web-vendor domain/analytics and GET /api/analytics.
class AnalyticsRepository {
  AnalyticsRepository(this._api);

  final VendorApiClient _api;

  Future<AnalyticsDataModel> fetchAnalytics({String period = 'month'}) async {
    final body = await _api.get('/api/analytics', {'period': period});
    return AnalyticsDataModel.fromJson(body);
  }
}

