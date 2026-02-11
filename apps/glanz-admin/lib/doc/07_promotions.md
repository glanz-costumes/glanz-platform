# 7. Promotions

Promotions list and management.

## Web-admin reference

- Route: `/dashboard/promotions`
- API: Promotions CRUD (check web-admin API routes)

## Main files to add

| File | Purpose |
|------|---------|
| `lib/features/promotions/screens/promotions_list_screen.dart` | List promotions |
| `lib/features/promotions/screens/promotion_create_screen.dart` | (Optional) Create promotion |
| `lib/features/promotions/screens/promotion_edit_screen.dart` | (Optional) Edit promotion |
| `lib/features/promotions/services/promotions_service.dart` | API calls |
| `lib/features/promotions/models/promotion.dart` | Promotion model |

## Models / types

- Promotion (id, name, type, value, start/end date, etc.)

## Status

- [ ] Promotions list
- [ ] Create / edit if needed
- [ ] Promotions service
