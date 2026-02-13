import 'package:supabase_flutter/supabase_flutter.dart';

import '../../home/models/home_models.dart';

class CategoryRepository {
  final SupabaseClient _client;

  CategoryRepository(this._client);

  Future<List<CategorySummary>> getCategories() async {
    final response = await _client
        .from('categories')
        .select('id, name, slug, image_url')
        .order('name');

    final data = List<Map<String, dynamic>>.from(response);
    return data.map((json) => CategorySummary.fromJson(json)).toList();
  }
}
