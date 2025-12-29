-- =====================================================
-- Glanz Platform - Seed Data
-- =====================================================
-- This migration adds initial data like categories
-- =====================================================

-- =====================================================
-- CATEGORIES SEED DATA
-- =====================================================

-- Main Categories (Parent Categories)
INSERT INTO public.categories (id, name, slug, description, event_type, sort_order, is_active) VALUES
-- School Events
('550e8400-e29b-41d4-a716-446655440001', 'School Costumes', 'school-costumes', 'Costumes for school events, competitions, and functions', 'school', 1, true),
('550e8400-e29b-41d4-a716-446655440002', 'Fancy Dress', 'fancy-dress', 'Fancy dress costumes for children', 'school', 2, true),

-- Wedding
('550e8400-e29b-41d4-a716-446655440003', 'Wedding Attire', 'wedding-attire', 'Traditional and modern wedding costumes', 'wedding', 3, true),
('550e8400-e29b-41d4-a716-446655440004', 'Bridal Wear', 'bridal-wear', 'Bridal costumes and accessories', 'wedding', 4, true),
('550e8400-e29b-41d4-a716-446655440005', 'Groom Wear', 'groom-wear', 'Groom costumes and accessories', 'wedding', 5, true),

-- Dance
('550e8400-e29b-41d4-a716-446655440006', 'Dance Costumes', 'dance-costumes', 'Costumes for dance performances', 'dance', 6, true),
('550e8400-e29b-41d4-a716-446655440007', 'Classical Dance', 'classical-dance', 'Bharatanatyam, Kathak, and other classical dance costumes', 'dance', 7, true),
('550e8400-e29b-41d4-a716-446655440008', 'Folk Dance', 'folk-dance', 'Traditional folk dance costumes', 'dance', 8, true),

-- Theatre
('550e8400-e29b-41d4-a716-446655440009', 'Theatre Costumes', 'theatre-costumes', 'Costumes for theatre and drama', 'theatre', 9, true),
('550e8400-e29b-41d4-a716-446655440010', 'Historical Costumes', 'historical-costumes', 'Period and historical drama costumes', 'theatre', 10, true),
('550e8400-e29b-41d4-a716-446655440011', 'Character Costumes', 'character-costumes', 'Character-specific costumes', 'theatre', 11, true),

-- Festival
('550e8400-e29b-41d4-a716-446655440012', 'Festival Wear', 'festival-wear', 'Traditional festival costumes', 'festival', 12, true),
('550e8400-e29b-41d4-a716-446655440013', 'Onam Costumes', 'onam-costumes', 'Traditional Onam attire', 'festival', 13, true),
('550e8400-e29b-41d4-a716-446655440014', 'Christmas Costumes', 'christmas-costumes', 'Christmas and New Year costumes', 'festival', 14, true),
('550e8400-e29b-41d4-a716-446655440015', 'Diwali Wear', 'diwali-wear', 'Traditional Diwali costumes', 'festival', 15, true),

-- Film
('550e8400-e29b-41d4-a716-446655440016', 'Film Costumes', 'film-costumes', 'Costumes for film and media production', 'film', 16, true),
('550e8400-e29b-41d4-a716-446655440017', 'Period Film Costumes', 'period-film-costumes', 'Historical period costumes for films', 'film', 17, true),

-- Other
('550e8400-e29b-41d4-a716-446655440018', 'Accessories', 'accessories', 'Costume accessories and props', 'other', 18, true),
('550e8400-e29b-41d4-a716-446655440019', 'Makeup & Props', 'makeup-props', 'Makeup kits and props for costumes', 'other', 19, true)
ON CONFLICT (id) DO NOTHING;

-- Sub-Categories (Child Categories)
INSERT INTO public.categories (id, name, slug, description, parent_id, event_type, sort_order, is_active) VALUES
-- School Costumes Sub-categories
('550e8400-e29b-41d4-a716-446655440020', 'Historical Characters', 'historical-characters', 'Historical figure costumes for school events', '550e8400-e29b-41d4-a716-446655440001', 'school', 1, true),
('550e8400-e29b-41d4-a716-446655440021', 'Scientists & Inventors', 'scientists-inventors', 'Scientist and inventor costumes', '550e8400-e29b-41d4-a716-446655440001', 'school', 2, true),
('550e8400-e29b-41d4-a716-446655440022', 'Freedom Fighters', 'freedom-fighters', 'Indian freedom fighter costumes', '550e8400-e29b-41d4-a716-446655440001', 'school', 3, true),
('550e8400-e29b-41d4-a716-446655440023', 'Animals & Birds', 'animals-birds', 'Animal and bird fancy dress costumes', '550e8400-e29b-41d4-a716-446655440002', 'school', 4, true),
('550e8400-e29b-41d4-a716-446655440024', 'Fruits & Vegetables', 'fruits-vegetables', 'Fruit and vegetable fancy dress', '550e8400-e29b-41d4-a716-446655440002', 'school', 5, true),

-- Wedding Sub-categories
('550e8400-e29b-41d4-a716-446655440025', 'Kerala Wedding', 'kerala-wedding', 'Traditional Kerala wedding attire', '550e8400-e29b-41d4-a716-446655440003', 'wedding', 6, true),
('550e8400-e29b-41d4-a716-446655440026', 'North Indian Wedding', 'north-indian-wedding', 'Traditional North Indian wedding attire', '550e8400-e29b-41d4-a716-446655440003', 'wedding', 7, true),
('550e8400-e29b-41d4-a716-446655440027', 'South Indian Wedding', 'south-indian-wedding', 'Traditional South Indian wedding attire', '550e8400-e29b-41d4-a716-446655440003', 'wedding', 8, true),

-- Dance Sub-categories
('550e8400-e29b-41d4-a716-446655440028', 'Bharatanatyam', 'bharatanatyam', 'Bharatanatyam dance costumes', '550e8400-e29b-41d4-a716-446655440007', 'dance', 9, true),
('550e8400-e29b-41d4-a716-446655440029', 'Kathak', 'kathak', 'Kathak dance costumes', '550e8400-e29b-41d4-a716-446655440007', 'dance', 10, true),
('550e8400-e29b-41d4-a716-446655440030', 'Kuchipudi', 'kuchipudi', 'Kuchipudi dance costumes', '550e8400-e29b-41d4-a716-446655440007', 'dance', 11, true),
('550e8400-e29b-41d4-a716-446655440031', 'Kerala Folk', 'kerala-folk', 'Kerala folk dance costumes', '550e8400-e29b-41d4-a716-446655440008', 'dance', 12, true),
('550e8400-e29b-41d4-a716-446655440032', 'Punjabi Folk', 'punjabi-folk', 'Punjabi folk dance costumes', '550e8400-e29b-41d4-a716-446655440008', 'dance', 13, true),

-- Theatre Sub-categories
('550e8400-e29b-41d4-a716-446655440033', 'Mahabharata Characters', 'mahabharata-characters', 'Mahabharata character costumes', '550e8400-e29b-41d4-a716-446655440011', 'theatre', 14, true),
('550e8400-e29b-41d4-a716-446655440034', 'Ramayana Characters', 'ramayana-characters', 'Ramayana character costumes', '550e8400-e29b-41d4-a716-446655440011', 'theatre', 15, true),
('550e8400-e29b-41d4-a716-446655440035', 'Mughal Period', 'mughal-period', 'Mughal period historical costumes', '550e8400-e29b-41d4-a716-446655440010', 'theatre', 16, true),
('550e8400-e29b-41d4-a716-446655440036', 'British Period', 'british-period', 'British colonial period costumes', '550e8400-e29b-41d4-a716-446655440010', 'theatre', 17, true),

-- Festival Sub-categories
('550e8400-e29b-41d4-a716-446655440037', 'Kasavu Sarees', 'kasavu-sarees', 'Traditional Kasavu sarees for Onam', '550e8400-e29b-41d4-a716-446655440013', 'festival', 18, true),
('550e8400-e29b-41d4-a716-446655440038', 'Mundu & Shirt', 'mundu-shirt', 'Traditional Mundu and shirt sets', '550e8400-e29b-41d4-a716-446655440013', 'festival', 19, true),
('550e8400-e29b-41d4-a716-446655440039', 'Santa Costumes', 'santa-costumes', 'Santa Claus and Christmas character costumes', '550e8400-e29b-41d4-a716-446655440014', 'festival', 20, true),
('550e8400-e29b-41d4-a716-446655440040', 'Traditional Sarees', 'traditional-sarees', 'Traditional sarees for Diwali', '550e8400-e29b-41d4-a716-446655440015', 'festival', 21, true),

-- Accessories Sub-categories
('550e8400-e29b-41d4-a716-446655440041', 'Jewelry', 'jewelry', 'Costume jewelry and accessories', '550e8400-e29b-41d4-a716-446655440018', 'other', 22, true),
('550e8400-e29b-41d4-a716-446655440042', 'Headgear', 'headgear', 'Crowns, turbans, and head accessories', '550e8400-e29b-41d4-a716-446655440018', 'other', 23, true),
('550e8400-e29b-41d4-a716-446655440043', 'Props', 'props', 'Costume props and accessories', '550e8400-e29b-41d4-a716-446655440018', 'other', 24, true),
('550e8400-e29b-41d4-a716-446655440044', 'Footwear', 'footwear', 'Traditional and costume footwear', '550e8400-e29b-41d4-a716-446655440018', 'other', 25, true)
ON CONFLICT (id) DO NOTHING;

-- =====================================================
-- NOTE: Admin User Creation
-- =====================================================
-- Admin users should be created through Supabase Auth UI
-- or via Edge Functions after authentication is set up.
-- 
-- To create an admin user manually:
-- 1. Create user in Supabase Auth
-- 2. Insert into public.users with role = 'admin'
-- 3. Example:
--    INSERT INTO public.users (id, email, role)
--    VALUES ('<auth_user_id>', 'admin@glanzcostumes.com', 'admin');
-- =====================================================

