-- =====================================================
-- Flexible Spin Limits: Per-User Spin Allocations
-- =====================================================

BEGIN;

-- Create user_spin_allocations table
-- Stores bonus spins granted to specific users for specific periods
CREATE TABLE public.user_spin_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.spin_wheel_campaigns(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  period_type TEXT NOT NULL CHECK (period_type IN ('daily', 'weekly', 'monthly', 'yearly')),
  allocated_spins INT NOT NULL CHECK (allocated_spins > 0),
  bonus_reason VARCHAR(255),
  active_from TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- One allocation per user per campaign per period type (prevents duplicates)
  UNIQUE(campaign_id, user_id, period_type)
);

-- Index for user allocation lookups
CREATE INDEX idx_user_allocations_lookup 
  ON public.user_spin_allocations(user_id, campaign_id, period_type);

-- Index for admin viewing allocations by campaign
CREATE INDEX idx_user_allocations_by_campaign
  ON public.user_spin_allocations(campaign_id);

-- Index for finding expired allocations (for cleanup)
CREATE INDEX idx_user_allocations_expired
  ON public.user_spin_allocations(expires_at);

-- Update trigger
CREATE OR REPLACE TRIGGER update_user_allocations_updated_at
  BEFORE UPDATE ON public.user_spin_allocations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- RLS: Users can read own allocations
-- Admins can manage allocations for their campaigns (enforce via API layer)
ALTER TABLE public.user_spin_allocations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_read_own_allocations"
  ON public.user_spin_allocations FOR SELECT
  USING (auth.uid() = user_id OR auth.jwt() ->> 'role' = 'admin');

COMMIT;
