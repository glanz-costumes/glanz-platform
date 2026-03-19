-- =====================================================
-- Reward Wallets: Batch Balance RPC
-- =====================================================

BEGIN;

CREATE OR REPLACE FUNCTION public.get_reward_wallet_balances_batch(wallet_ids UUID[])
RETURNS TABLE (
  wallet_id UUID,
  balance DECIMAL(10, 2),
  available_points DECIMAL(10, 2)
)
LANGUAGE sql
STABLE
AS $$
  SELECT
    rt.wallet_id,
    COALESCE(
      SUM(
        CASE
          WHEN rt.expiry_at IS NULL OR rt.expiry_at > NOW() THEN rt.points
          ELSE 0
        END
      ),
      0
    )::DECIMAL(10, 2) AS balance,
    COALESCE(
      SUM(
        CASE
          WHEN (rt.expiry_at IS NULL OR rt.expiry_at > NOW())
            AND rt.type IN ('EARN', 'ADMIN_ADJUSTMENT') THEN rt.points
          ELSE 0
        END
      ),
      0
    )::DECIMAL(10, 2) AS available_points
  FROM public.reward_transactions rt
  WHERE rt.wallet_id = ANY(wallet_ids)
  GROUP BY rt.wallet_id;
$$;

COMMENT ON FUNCTION public.get_reward_wallet_balances_batch(UUID[])
IS 'Batch calculate balance and available points for wallet IDs.';

COMMIT;
