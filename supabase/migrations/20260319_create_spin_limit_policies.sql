-- =====================================================
-- Flexible Spin Limits: Multi-Period Limit Policies
-- =====================================================

BEGIN;

-- Create spin_limit_policies table
-- Stores configurable policies for daily/weekly/monthly/yearly limits per campaign
CREATE TABLE public.spin_limit_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.spin_wheel_campaigns(id) ON DELETE CASCADE,
  period_type TEXT NOT NULL CHECK (period_type IN ('daily', 'weekly', 'monthly', 'yearly')),
  limit_count INT NOT NULL CHECK (limit_count > 0) DEFAULT 1,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Only one active policy per campaign per period type
  UNIQUE(campaign_id, period_type)
);

-- Index for fast lookups
CREATE INDEX idx_spin_limits_campaign_period 
  ON public.spin_limit_policies(campaign_id, period_type, is_active);

CREATE INDEX idx_spin_limits_is_active 
  ON public.spin_limit_policies(is_active) 
  WHERE is_active = true;

-- Update trigger to set updated_at
CREATE OR REPLACE TRIGGER update_spin_limit_policies_updated_at
  BEFORE UPDATE ON public.spin_limit_policies
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- RLS: Admins can manage policies for their campaigns (enforce via API layer for now)
ALTER TABLE public.spin_limit_policies ENABLE ROW LEVEL SECURITY;

COMMIT;
