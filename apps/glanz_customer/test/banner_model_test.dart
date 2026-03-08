import 'package:flutter_test/flutter_test.dart';
import 'package:glanz_customer/features/home/models/home_models.dart';

void main() {
  group('BannerRow Model Tests', () {
    test('fromJson should correctly map video_url', () {
      final json = {
        'id': 'test-id',
        'title': 'Test Banner',
        'video_url': 'https://example.com/video.mp4',
        'link_type': 'external',
        'link_url': 'https://glanzcostumes.com',
      };

      final banner = BannerRow.fromJson(json);

      expect(banner.id, 'test-id');
      expect(banner.title, 'Test Banner');
      expect(banner.videoUrl, 'https://example.com/video.mp4');
    });

    test('toJson should correctly include video_url', () {
      const banner = BannerRow(
        id: 'test-id',
        title: 'Test Banner',
        videoUrl: 'https://example.com/video.mp4',
      );

      final json = banner.toJson();

      expect(json['video_url'], 'https://example.com/video.mp4');
    });

    test('fromJson should handle null video_url', () {
      final json = {'id': 'test-id', 'title': 'Test Banner', 'video_url': null};

      final banner = BannerRow.fromJson(json);

      expect(banner.videoUrl, isNull);
    });
  });
}
