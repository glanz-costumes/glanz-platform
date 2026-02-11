# 15. Settings

App/admin settings (e.g. profile, preferences, or app config).

## Web-admin reference

- Route: `/dashboard/settings`
- API: `GET/PUT /api/settings`, `GET/PUT /api/settings/[key]`

## Main files to add

| File | Purpose |
|------|---------|
| `lib/features/settings/screens/settings_screen.dart` | Settings page (sections) |
| `lib/features/settings/services/settings_service.dart` | API calls for settings |
| `lib/features/settings/widgets/setting_row.dart` | (Optional) Key-value or toggle row |

## Models / types

- Setting (key, value) or typed settings (theme, notifications, etc.)

## Status

- [ ] Settings screen
- [ ] Settings service
- [ ] Persist preferences if needed
