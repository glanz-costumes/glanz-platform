# 10. Settlements

Settlement list and settlement detail (vendor payouts).

## Web-admin reference

- Routes: `/dashboard/settlements`, `/dashboard/settlements/[id]`
- API: `GET /api/settlements`, `GET /api/settlements/[id]`, vendor collect-settlement

## Main files to add

| File | Purpose |
|------|---------|
| `lib/features/settlements/screens/settlements_list_screen.dart` | List settlements |
| `lib/features/settlements/screens/settlement_detail_screen.dart` | Settlement detail (items, status) |
| `lib/features/settlements/services/settlements_service.dart` | API calls |
| `lib/features/settlements/models/settlement.dart` | Settlement model |

## Models / types

- Settlement, SettlementItem, SettlementStatus

## Status

- [ ] Settlements list
- [ ] Settlement detail
- [ ] Settlements service
