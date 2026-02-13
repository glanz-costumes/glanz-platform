# 6. Products

Product list and product detail (admin view across all vendors).

## Web-admin reference

- Routes: `/dashboard/products`, `/dashboard/products/[id]`
- API: `GET /api/products`, `GET /api/products/[id]` (admin scope)

## Main files to add

| File | Purpose |
|------|---------|
| `lib/features/products/screens/products_list_screen.dart` | List products (filter by vendor/category) |
| `lib/features/products/screens/product_detail_screen.dart` | Product detail (info, variants) |
| `lib/features/products/services/products_service.dart` | API calls |
| `lib/features/products/models/product.dart` | Product, ProductVariant models |

## Models / types

- Product, ProductVariant, ProductListItem

## Status

- [ ] Products list
- [ ] Product detail
- [ ] Products service
- [ ] Filters (vendor, category)
