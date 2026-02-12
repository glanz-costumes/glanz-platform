# 13. Reviews

Product/customer reviews list and detail.

## Web-admin reference

- Route: `/dashboard/reviews`
- API: Reviews list (check web-admin API)

## Main files to add

| File | Purpose |
|------|---------|
| `lib/features/reviews/screens/reviews_list_screen.dart` | List reviews (filter by product/customer) |
| `lib/features/reviews/screens/review_detail_screen.dart` | (Optional) Full review detail |
| `lib/features/reviews/services/reviews_service.dart` | API calls |
| `lib/features/reviews/models/review.dart` | Review model |
| `lib/features/reviews/widgets/review_card.dart` | Review row/card widget |

## Models / types

- Review (id, product, customer, rating, text, date)

## Status

- [ ] Reviews list
- [ ] Review detail / dialog
- [ ] Reviews service
