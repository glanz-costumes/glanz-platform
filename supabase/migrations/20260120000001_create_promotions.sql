-- Create promotions table
CREATE TABLE public.promotions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    promotion_type TEXT DEFAULT 'deal_of_the_week',
    start_date TIMESTAMPTZ,
    end_date TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT true,
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    -- Ensure one active promotion of a type per product
    UNIQUE(product_id, promotion_type)
);

-- Indexes
CREATE INDEX idx_promotions_product_id ON public.promotions(product_id);
CREATE INDEX idx_promotions_is_active ON public.promotions(is_active);

-- Trigger for updated_at
CREATE TRIGGER update_promotions_updated_at BEFORE UPDATE ON public.promotions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Public can view active promotions
CREATE POLICY "Public can view active promotions"
ON public.promotions FOR SELECT
USING (is_active = true);

-- Admins can manage all promotions
CREATE POLICY "Admins can manage all promotions"
ON public.promotions FOR ALL
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

-- Function to handle product soft delete or deactivation
CREATE OR REPLACE FUNCTION handle_product_promotion_status()
RETURNS TRIGGER AS $$
BEGIN
    -- If product is soft deleted or deactivated
    IF (NEW.is_deleted = true AND OLD.is_deleted = false) OR 
       (NEW.is_active = false AND OLD.is_active = true) THEN
        -- Deactivate any associated promotions
        UPDATE public.promotions
        SET is_active = false
        WHERE product_id = NEW.id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger on products table
CREATE TRIGGER deactivate_promotions_on_product_change AFTER UPDATE ON public.products
    FOR EACH ROW EXECUTE FUNCTION handle_product_promotion_status();
