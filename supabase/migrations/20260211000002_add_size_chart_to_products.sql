-- Add size chart columns to products table (matches web-vendor API)
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS size_chart_url TEXT,
  ADD COLUMN IF NOT EXISTS size_chart_table JSONB,
  ADD COLUMN IF NOT EXISTS size_chart_columns JSONB,
  ADD COLUMN IF NOT EXISTS size_chart_guidelines TEXT;
