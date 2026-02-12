# 5. Banners

Banner list, create, and edit (e.g. homepage banners).

## Web-admin reference

- Routes: `/dashboard/banners`, `/dashboard/banners/new`, `/dashboard/banners/[id]/edit`
- API: Banners CRUD (exact routes depend on web-admin API)

## Main files to add

| File | Purpose |
|------|---------|
| `lib/features/banners/screens/banners_list_screen.dart` | List banners |
| `lib/features/banners/screens/banner_create_screen.dart` | Create banner |
| `lib/features/banners/screens/banner_edit_screen.dart` | Edit banner |
| `lib/features/banners/services/banners_service.dart` | API calls |
| `lib/features/banners/models/banner.dart` | Banner model |
| `lib/features/banners/widgets/banner_image_picker.dart` | (Optional) Image upload |

## Models / types

- Banner (id, imageUrl, link, order, active, etc.)

## Status

- [ ] Banners list
- [ ] Create / edit banner
- [ ] Banners service
- [ ] Image upload if needed
