# 8. Customers

Customer list and customer detail (orders, addresses, profile).

## Web-admin reference

- Routes: `/dashboard/customers`, `/dashboard/customers/[id]`
- API: `GET /api/customers`, `GET /api/customers/[id]`

## Main files to add

| File | Purpose |
|------|---------|
| `lib/features/customers/screens/customers_list_screen.dart` | List customers |
| `lib/features/customers/screens/customer_detail_screen.dart` | Profile, orders, addresses |
| `lib/features/customers/services/customers_service.dart` | API calls |
| `lib/features/customers/models/customer.dart` | Customer model |
| `lib/features/customers/widgets/customer_orders_list.dart` | (Optional) Orders in detail |

## Models / types

- Customer, CustomerOrder, Address

## Status

- [ ] Customers list
- [ ] Customer detail (tabs or sections)
- [ ] Customers service
