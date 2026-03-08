# 4. Categories

Category list, detail, and create.

## Web-admin reference

- Routes: `/dashboard/categories`, `/dashboard/categories/new`, `/dashboard/categories/[id]`
- API: `GET/POST /api/categories`, `GET/PUT /api/categories/[id]`

## Main files to add

| File | Purpose |
|------|---------|
| `lib/features/categories/screens/categories_list_screen.dart` | List categories |
| `lib/features/categories/screens/category_detail_screen.dart` | Single category view |
| `lib/features/categories/screens/category_create_screen.dart` | Create category |
| `lib/features/categories/services/categories_service.dart` | API calls |
| `lib/features/categories/models/category.dart` | Category model |

## Models / types

- Category, CategoryWithCount (if API returns product count)

## Status

- [ ] Categories list
- [ ] Category detail
- [ ] Create category
- [ ] Categories service
