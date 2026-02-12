# 11. Reward rules

Configure reward/points rules (e.g. earn per order, redeem rules).

## Web-admin reference

- Route: `/dashboard/reward-rules`
- API: `GET/PUT /api/reward-rules`, `GET/PUT /api/reward-rules/[id]`

## Main files to add

| File | Purpose |
|------|---------|
| `lib/features/reward_rules/screens/reward_rules_screen.dart` | List/edit reward rules |
| `lib/features/reward_rules/services/reward_rules_service.dart` | API calls |
| `lib/features/reward_rules/models/reward_rule.dart` | RewardRule model |

## Models / types

- RewardRule (earn rate, redeem rate, etc.)

## Status

- [ ] Reward rules screen
- [ ] Reward rules service
- [ ] Create/edit rule if needed
