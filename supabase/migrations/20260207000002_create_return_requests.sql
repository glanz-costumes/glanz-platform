-- ============================================================
-- Return requests table  
-- ============================================================

CREATE TABLE IF NOT EXISTS public.return_requests (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id      UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  order_item_id UUID NOT NULL REFERENCES public.order_items(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  request_type  TEXT NOT NULL CHECK (request_type IN ('return', 'exchange')),
  reason        TEXT NOT NULL,
  details       TEXT,
  status        TEXT NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'approved', 'rejected', 'completed')),
  admin_notes   TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_return_requests_order ON public.return_requests (order_id);
CREATE INDEX IF NOT EXISTS idx_return_requests_user  ON public.return_requests (user_id);

-- RLS -----------------------------------------------------------
ALTER TABLE public.return_requests ENABLE ROW LEVEL SECURITY;

-- Users can view their own return requests
CREATE POLICY "Users can view own return requests"
  ON public.return_requests FOR SELECT
  USING (auth.uid() = user_id);

-- Users can create return requests for their own orders
CREATE POLICY "Users can create return requests"
  ON public.return_requests FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Only service_role can update (admin dashboard handles status changes)
