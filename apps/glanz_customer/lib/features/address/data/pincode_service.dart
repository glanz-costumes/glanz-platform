import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

/// Result of a pincode lookup.
@immutable
class PincodeResult {
  final String city;
  final String state;
  final String district;

  const PincodeResult({
    required this.city,
    required this.state,
    required this.district,
  });
}

/// Service to look up city/state from Indian pincode using India Post API.
class PincodeService {
  static final PincodeService _instance = PincodeService._();
  factory PincodeService() => _instance;
  PincodeService._();

  /// Cache to avoid repeated API calls for the same pincode.
  final Map<String, PincodeResult?> _cache = {};

  /// Look up city and state for a 6-digit Indian pincode.
  /// Returns null if the pincode is invalid or the API call fails.
  Future<PincodeResult?> lookup(String pincode) async {
    if (pincode.length != 6) return null;

    if (_cache.containsKey(pincode)) return _cache[pincode];

    try {
      final response = await http
          .get(Uri.parse('https://api.postalpincode.in/pincode/$pincode'))
          .timeout(const Duration(seconds: 5));

      if (response.statusCode != 200) return null;

      final data = jsonDecode(response.body) as List<dynamic>;
      if (data.isEmpty) return null;

      final first = data[0] as Map<String, dynamic>;
      if (first['Status'] != 'Success') return null;

      final postOffices = first['PostOffice'] as List<dynamic>?;
      if (postOffices == null || postOffices.isEmpty) return null;

      final po = postOffices[0] as Map<String, dynamic>;
      final result = PincodeResult(
        city: (po['Block'] as String? ?? po['District'] as String? ?? '')
            .toString(),
        state: (po['State'] as String? ?? '').toString(),
        district: (po['District'] as String? ?? '').toString(),
      );

      // Use district if city/block is "NA" or empty
      final finalCity = (result.city.isEmpty || result.city == 'NA')
          ? result.district
          : result.city;

      final finalResult = PincodeResult(
        city: finalCity,
        state: result.state,
        district: result.district,
      );

      _cache[pincode] = finalResult;
      return finalResult;
    } catch (e) {
      debugPrint('Pincode lookup failed: $e');
      return null;
    }
  }
}
