# 2. Dashboard (home)

Home screen after login: overview stats and quick links.

## Web-admin reference

- Route: `/dashboard`
- API: Can aggregate from orders, vendors, customers, or dedicated stats endpoint

## Main files to add

| File | Purpose |
|------|---------|
| `lib/features/dashboard/screens/dashboard_screen.dart` | Main dashboard page |
| `lib/features/dashboard/widgets/stat_card.dart` | Card for a single metric |
| `lib/features/dashboard/widgets/quick_actions.dart` | Links to Vendors, Orders, etc. |
| `lib/features/dashboard/services/dashboard_service.dart` | Fetch stats (if API exists) |

## Models / types

- Dashboard stats (e.g. total orders, revenue, vendors count, pending settlements)

## Status

- [ ] Dashboard screen layout
- [ ] Stat cards (placeholders or real API)
- [ ] Navigation to other modules
