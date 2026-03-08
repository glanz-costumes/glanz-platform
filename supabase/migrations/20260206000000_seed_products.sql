-- Seed Test Products and Variants
-- Date: 2026-02-06

-- 1. Ensure a dummy vendor exists (linked to a placeholder user)
-- Note: In a real system, you'd link to an actual auth.user
-- For seeding, we'll try to find an existing vendor or create a placeholder if possible
-- However, creating a user requires auth schema access which is restricted.
-- We will assume there's at least one vendor or create one with a fallback UUID if RLS allows.

DO $$
DECLARE
    v_user_id UUID := '00000000-0000-0000-0000-000000000001';
    v_vendor_id UUID := '00000000-0000-0000-0000-000000000001';
    v_cat_wedding UUID := '550e8400-e29b-41d4-a716-446655440003';
    v_cat_school UUID := '550e8400-e29b-41d4-a716-446655440001';
    v_product_id UUID;
BEGIN
    -- Create dummy user if not exists
    INSERT INTO public.users (id, email, full_name, role)
    VALUES (v_user_id, 'test-vendor@example.com', 'Test Vendor', 'vendor')
    ON CONFLICT (id) DO NOTHING;

    -- Create dummy vendor if not exists
    INSERT INTO public.vendors (id, user_id, store_name, store_slug, status)
    VALUES (v_vendor_id, v_user_id, 'Glanz Test Store', 'glanz-test-store', 'active')
    ON CONFLICT (id) DO NOTHING;

    -- Product 1: Kerala Traditional Saree (Wedding)
    v_product_id := '00000000-0000-0000-0000-000000000101';
    INSERT INTO public.products (id, vendor_id, category_id, name, slug, description, short_description, base_price, is_active, is_deleted, gender, age_group)
    VALUES (
        v_product_id, 
        v_vendor_id, 
        v_cat_wedding, 
        'Kerala Traditional Kasavu Saree', 
        'kerala-traditional-kasavu-saree', 
        'Beautiful traditional Kerala Kasavu Saree with golden border. Perfect for weddings and festivals.', 
        'Traditional golden border saree', 
        2500.00, 
        true, 
        false, 
        ARRAY['female'], 
        ARRAY['adult']
    )
    ON CONFLICT (id) DO NOTHING;

    -- Variants for Product 1
    INSERT INTO public.product_variants (product_id, sku, name, size, price, stock_quantity, is_available)
    VALUES 
        (v_product_id, 'KASAVU-S', 'Small', 'S', 2500.00, 10, true),
        (v_product_id, 'KASAVU-M', 'Medium', 'M', 2500.00, 15, true),
        (v_product_id, 'KASAVU-L', 'Large', 'L', 2500.00, 5, true)
    ON CONFLICT (sku) DO NOTHING;

    -- Product 2: School Uniform (School)
    v_product_id := '00000000-0000-0000-0000-000000000102';
    INSERT INTO public.products (id, vendor_id, category_id, name, slug, description, short_description, base_price, is_active, is_deleted, gender, age_group)
    VALUES (
        v_product_id, 
        v_vendor_id, 
        v_cat_school, 
        'Standard School Uniform Set', 
        'standard-school-uniform-set', 
        'High quality cotton school uniform set for boys and girls.', 
        'Complete school uniform set', 
        1200.00, 
        true, 
        false, 
        ARRAY['male', 'female'], 
        ARRAY['child', 'teen']
    )
    ON CONFLICT (id) DO NOTHING;

    -- Variants for Product 2
    INSERT INTO public.product_variants (product_id, sku, name, size, price, stock_quantity, is_available)
    VALUES 
        (v_product_id, 'SCH-UNI-30', 'Size 30', '30', 1200.00, 20, true),
        (v_product_id, 'SCH-UNI-32', 'Size 32', '32', 1200.00, 20, true)
    ON CONFLICT (sku) DO NOTHING;

    -- Product 3: Dance Costume (Classical Dance)
    v_product_id := '00000000-0000-0000-0000-000000000103';
    INSERT INTO public.products (id, vendor_id, category_id, name, slug, description, short_description, base_price, is_active, is_deleted, gender, age_group)
    VALUES (
        v_product_id, 
        v_vendor_id, 
        '550e8400-e29b-41d4-a716-446655440007', 
        'Bharatanatyam Dance Costume', 
        'bharatanatyam-dance-costume', 
        'Professional Bharatanatyam dance costume made from high quality silk.', 
        'Silk dance costume', 
        4500.00, 
        true, 
        false, 
        ARRAY['female'], 
        ARRAY['child', 'teen', 'adult']
    )
    ON CONFLICT (id) DO NOTHING;

    -- Variants for Product 3
    INSERT INTO public.product_variants (product_id, sku, name, size, price, stock_quantity, is_available)
    VALUES 
        (v_product_id, 'BH-DANCE-M', 'Medium Silk', 'M', 4500.00, 8, true)
    ON CONFLICT (sku) DO NOTHING;

END $$;
