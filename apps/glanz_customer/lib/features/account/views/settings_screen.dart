import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

const _primary = Color(0xFF2E338E);

/// Provider to fetch & cache user notification settings.
final userSettingsProvider = FutureProvider.autoDispose<Map<String, bool>>((
  ref,
) async {
  final client = Supabase.instance.client;
  final userId = client.auth.currentUser?.id;
  if (userId == null) return _defaults;

  final row = await client
      .from('user_settings')
      .select()
      .eq('user_id', userId)
      .maybeSingle();

  if (row == null) return _defaults;

  return {
    'email_notifications': row['email_notifications'] as bool? ?? true,
    'sms_notifications': row['sms_notifications'] as bool? ?? false,
    'promotional_emails': row['promotional_emails'] as bool? ?? true,
  };
});

const _defaults = {
  'email_notifications': true,
  'sms_notifications': false,
  'promotional_emails': true,
};

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  static const routeName = 'settings';

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  bool _emailNotifications = true;
  bool _smsNotifications = false;
  bool _promotionalEmails = true;
  bool _loaded = false;
  bool _saving = false;

  Future<void> _save(String key, bool value) async {
    setState(() => _saving = true);
    try {
      final client = Supabase.instance.client;
      final userId = client.auth.currentUser?.id;
      if (userId == null) return;

      await client.from('user_settings').upsert({
        'user_id': userId,
        key: value,
        'updated_at': DateTime.now().toUtc().toIso8601String(),
      });

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Settings updated'),
            backgroundColor: Colors.green,
            duration: Duration(seconds: 1),
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Failed to update: $e'),
            backgroundColor: Colors.red,
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        title: const Text(
          'Settings',
          style: TextStyle(fontWeight: FontWeight.bold),
        ),
        backgroundColor: Colors.white,
        foregroundColor: Colors.black87,
        elevation: 0,
        centerTitle: true,
      ),
      body: Consumer(
        builder: (context, ref, _) {
          final settingsAsync = ref.watch(userSettingsProvider);

          return settingsAsync.when(
            loading: () =>
                const Center(child: CircularProgressIndicator(color: _primary)),
            error: (err, _) => Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Icon(Icons.error_outline, size: 48, color: Colors.grey),
                  const SizedBox(height: 12),
                  Text(
                    'Failed to load settings',
                    style: TextStyle(color: Colors.grey.shade600),
                  ),
                  const SizedBox(height: 16),
                  TextButton(
                    onPressed: () => ref.invalidate(userSettingsProvider),
                    child: const Text(
                      'Retry',
                      style: TextStyle(color: _primary),
                    ),
                  ),
                ],
              ),
            ),
            data: (settings) {
              if (!_loaded) {
                _emailNotifications = settings['email_notifications'] ?? true;
                _smsNotifications = settings['sms_notifications'] ?? false;
                _promotionalEmails = settings['promotional_emails'] ?? true;
                _loaded = true;
              }

              return SingleChildScrollView(
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Section: Notifications
                    _buildSectionLabel('NOTIFICATIONS'),
                    const SizedBox(height: 12),
                    _buildSettingsCard([
                      _SettingsTile(
                        icon: Icons.email_outlined,
                        title: 'Email Notifications',
                        subtitle: 'Receive order updates and alerts via email',
                        value: _emailNotifications,
                        onChanged: (v) {
                          setState(() => _emailNotifications = v);
                          _save('email_notifications', v);
                        },
                      ),
                      const Divider(height: 1, indent: 56),
                      _SettingsTile(
                        icon: Icons.sms_outlined,
                        title: 'SMS Notifications',
                        subtitle: 'Receive order updates via text messages',
                        value: _smsNotifications,
                        onChanged: (v) {
                          setState(() => _smsNotifications = v);
                          _save('sms_notifications', v);
                        },
                      ),
                      const Divider(height: 1, indent: 56),
                      _SettingsTile(
                        icon: Icons.campaign_outlined,
                        title: 'Promotional Emails',
                        subtitle: 'Deals, discounts, and new arrivals',
                        value: _promotionalEmails,
                        onChanged: (v) {
                          setState(() => _promotionalEmails = v);
                          _save('promotional_emails', v);
                        },
                      ),
                    ]),

                    const SizedBox(height: 32),

                    // Section: App Info
                    _buildSectionLabel('APP'),
                    const SizedBox(height: 12),
                    _buildSettingsCard([
                      ListTile(
                        leading: Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(color: Colors.grey.shade100),
                          ),
                          child: const Icon(
                            Icons.info_outline,
                            size: 20,
                            color: Colors.black87,
                          ),
                        ),
                        title: const Text(
                          'App Version',
                          style: TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                        trailing: Text(
                          '1.0.0',
                          style: TextStyle(
                            fontSize: 13,
                            color: Colors.grey.shade500,
                          ),
                        ),
                      ),
                    ]),

                    if (_saving)
                      const Padding(
                        padding: EdgeInsets.only(top: 24),
                        child: Center(
                          child: SizedBox(
                            width: 20,
                            height: 20,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: _primary,
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              );
            },
          );
        },
      ),
    );
  }

  Widget _buildSectionLabel(String label) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 4),
      child: Text(
        label,
        style: const TextStyle(
          fontSize: 12,
          fontWeight: FontWeight.bold,
          letterSpacing: 1.2,
          color: Colors.grey,
        ),
      ),
    );
  }

  Widget _buildSettingsCard(List<Widget> children) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: Colors.grey.shade100),
      ),
      child: Column(children: children),
    );
  }
}

class _SettingsTile extends StatelessWidget {
  const _SettingsTile({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.value,
    required this.onChanged,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final bool value;
  final ValueChanged<bool> onChanged;

  @override
  Widget build(BuildContext context) {
    return SwitchListTile(
      activeTrackColor: _primary.withValues(alpha: 0.5),
      activeThumbColor: _primary,
      value: value,
      onChanged: onChanged,
      secondary: Container(
        padding: const EdgeInsets.all(8),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: Colors.grey.shade100),
        ),
        child: Icon(icon, size: 20, color: Colors.black87),
      ),
      title: Text(
        title,
        style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w500),
      ),
      subtitle: Text(
        subtitle,
        style: TextStyle(fontSize: 12, color: Colors.grey.shade500),
      ),
    );
  }
}
