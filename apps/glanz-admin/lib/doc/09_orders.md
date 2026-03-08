# 9. Orders

Order list, order detail, and create order.

## Web-admin reference

- Routes: `/dashboard/orders`, `/dashboard/orders/new`, `/dashboard/orders/[id]`
- API: `GET/POST /api/orders`, `GET /api/orders/[id]`, invoice, payment (Razorpay verify, mark-paid)

## Main files to add

| File | Purpose |
|------|---------|
| `lib/features/orders/screens/orders_list_screen.dart` | List orders (filters, pagination) |
| `lib/features/orders/screens/order_detail_screen.dart` | Order detail (items, status, payment) |
| `lib/features/orders/screens/order_create_screen.dart` | Create order (customer, items) |
| `lib/features/orders/services/orders_service.dart` | API calls (list, get, create, invoice) |
| `lib/features/orders/models/order.dart` | Order, OrderItem, OrderStatus |
| `lib/features/orders/widgets/order_status_badge.dart` | Status chip |

## Models / types

- Order, OrderItem, OrderStatus, PaymentStatus

## Status

- [ ] Orders list + filters
- [ ] Order detail
- [ ] Create order
- [ ] Orders service
- [ ] Invoice / payment actions if needed
