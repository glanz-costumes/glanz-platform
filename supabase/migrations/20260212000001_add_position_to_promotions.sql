-- Migration: Add position column to promotions table
ALTER TABLE public.promotions ADD COLUMN position INTEGER DEFAULT 0;

-- Optional: Initialize position with existing ID sequence order or created_at if desired
-- UPDATE public.promotions SET position = array_position(ARRAY(SELECT id FROM public.promotions ORDER BY created_at ASC), id);
