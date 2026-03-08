-- Add product_color_id to wishlists table
ALTER TABLE public.wishlists ADD COLUMN product_color_id UUID REFERENCES public.product_colors(id) ON DELETE CASCADE;

-- Update unique constraint to include product_color_id
-- We need to drop the old constraint first. Usually it's named 'wishlists_user_id_product_id_key' or similar.
-- Let's check the current constraint name. Based on the previous migration it was UNIQUE(user_id, product_id).
-- We'll drop and recreate it.
ALTER TABLE public.wishlists DROP CONSTRAINT IF EXISTS wishlists_user_id_product_id_key;
ALTER TABLE public.wishlists ADD CONSTRAINT wishlists_user_id_product_id_color_id_key UNIQUE (user_id, product_id, product_color_id);

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_wishlists_product_color_id ON public.wishlists(product_color_id);
