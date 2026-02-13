# 12. Reward wallets

Customer reward wallets: list and detail, adjust balance.

## Web-admin reference

- Routes: `/dashboard/reward-wallets`, `/dashboard/reward-wallets/[id]`
- API: `GET /api/reward-wallets`, `GET /api/reward-wallets/[id]`, `POST /api/reward-wallets/[id]/adjust`

## Main files to add

| File | Purpose |
|------|---------|
| `lib/features/reward_wallets/screens/reward_wallets_list_screen.dart` | List wallets (by customer) |
| `lib/features/reward_wallets/screens/reward_wallet_detail_screen.dart` | Wallet detail + history |
| `lib/features/reward_wallets/screens/adjust_balance_screen.dart` | (Optional) Adjust balance dialog/screen |
| `lib/features/reward_wallets/services/reward_wallets_service.dart` | API calls |
| `lib/features/reward_wallets/models/reward_wallet.dart` | RewardWallet, Transaction |

## Models / types

- RewardWallet, WalletTransaction

## Status

- [ ] Reward wallets list
- [ ] Wallet detail
- [ ] Adjust balance
- [ ] Reward wallets service
