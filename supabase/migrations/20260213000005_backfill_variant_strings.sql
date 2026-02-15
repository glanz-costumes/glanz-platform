-- Backfill variant strings from normalized tables
UPDATE public.product_variants v
SET 
  color = c.color_name
FROM public.product_colors c
WHERE v.color_id = c.id AND v.color IS NULL;

UPDATE public.product_variants v
SET 
  size = s.size_name
FROM public.product_sizes s
WHERE v.size_id = s.id AND v.size IS NULL;
