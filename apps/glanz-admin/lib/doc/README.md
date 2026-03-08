# Glanz Admin – Modules

This folder documents the **15 modules** for the Glanz Admin Flutter app. Each module has its own doc file; we work on them one by one.

---

## List of all 15 modules

| # | Module | Doc file | Status |
|---|--------|----------|--------|
| 1 | [Authentication](#1-authentication) | [01_auth.md](01_auth.md) | — |
| 2 | [Dashboard (home)](#2-dashboard-home) | [02_dashboard.md](02_dashboard.md) | — |
| 3 | [Vendors](#3-vendors) | [03_vendors.md](03_vendors.md) | — |
| 4 | [Categories](#4-categories) | [04_categories.md](04_categories.md) | — |
| 5 | [Banners](#5-banners) | [05_banners.md](05_banners.md) | — |
| 6 | [Products](#6-products) | [06_products.md](06_products.md) | — |
| 7 | [Promotions](#7-promotions) | [07_promotions.md](07_promotions.md) | — |
| 8 | [Customers](#8-customers) | [08_customers.md](08_customers.md) | — |
| 9 | [Orders](#9-orders) | [09_orders.md](09_orders.md) | — |
| 10 | [Settlements](#10-settlements) | [10_settlements.md](10_settlements.md) | — |
| 11 | [Reward rules](#11-reward-rules) | [11_reward_rules.md](11_reward_rules.md) | — |
| 12 | [Reward wallets](#12-reward-wallets) | [12_reward_wallets.md](12_reward_wallets.md) | — |
| 13 | [Reviews](#13-reviews) | [13_reviews.md](13_reviews.md) | — |
| 14 | [Audit logs](#14-audit-logs) | [14_audit_logs.md](14_audit_logs.md) | — |
| 15 | [Settings](#15-settings) | [15_settings.md](15_settings.md) | — |

---

## Suggested order of work

1. **01_auth** – Login and session (required first).
2. **02_dashboard** – Home / overview after login.
3. **03_vendors** – Vendor list, detail, create, edit.
4. **04_categories** – Category list, detail, create.
5. **05_banners** – Banner list, create, edit.
6. **06_products** – Product list, detail.
7. **07_promotions** – Promotions list and management.
8. **08_customers** – Customer list, detail.
9. **09_orders** – Order list, detail, create.
10. **10_settlements** – Settlement list, detail.
11. **11_reward_rules** – Reward rules config.
12. **12_reward_wallets** – Wallet list, detail, adjust.
13. **13_reviews** – Reviews list and details.
14. **14_audit_logs** – Audit log viewer.
15. **15_settings** – App/settings screen.

---

## Folder structure (target)

```
lib/
├── doc/           # This folder – module docs
├── core/          # Config, constants, utils
├── features/      # One folder per module (e.g. auth, dashboard, vendors)
│   ├── auth/
│   ├── dashboard/
│   ├── vendors/
│   └── ...
├── shared/        # Widgets, services used by multiple modules
└── main.dart
```

Each module doc lists **main files** (screens, services, models) to add under `features/<module>/`.
