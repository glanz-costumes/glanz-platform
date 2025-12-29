-- =====================================================
-- Glanz Platform - Row Level Security (RLS) Policies
-- =====================================================
-- This migration enables RLS and creates security policies
-- for multi-tenant data isolation
-- =====================================================

-- Enable Row Level Security on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- HELPER FUNCTIONS FOR RLS
-- =====================================================

-- Function to check if user is admin
CREATE OR REPLACE FUNCTION public.is_admin(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.users
        WHERE id = user_id AND role = 'admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user is vendor
CREATE OR REPLACE FUNCTION public.is_vendor(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.users
        WHERE id = user_id AND role = 'vendor'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get vendor_id for a user
CREATE OR REPLACE FUNCTION public.get_user_vendor_id(user_id UUID)
RETURNS UUID AS $$
BEGIN
    RETURN (
        SELECT id FROM public.vendors
        WHERE vendors.user_id = get_user_vendor_id.user_id
        LIMIT 1
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user is vendor member
CREATE OR REPLACE FUNCTION public.is_vendor_member(user_id UUID, vendor_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.vendor_members
        WHERE vendor_members.user_id = is_vendor_member.user_id
        AND vendor_members.vendor_id = is_vendor_member.vendor_id
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user owns or is member of vendor
CREATE OR REPLACE FUNCTION public.user_has_vendor_access(user_id UUID, vendor_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN (
        -- User owns the vendor
        EXISTS (SELECT 1 FROM public.vendors WHERE id = vendor_id AND vendors.user_id = user_has_vendor_access.user_id)
        OR
        -- User is a member of the vendor
        is_vendor_member(user_id, vendor_id)
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- USERS TABLE POLICIES
-- =====================================================

-- Users can view their own profile
CREATE POLICY "Users can view own profile"
ON public.users FOR SELECT
USING (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
ON public.users FOR UPDATE
USING (auth.uid() = id);

-- Admins can view all users
CREATE POLICY "Admins can view all users"
ON public.users FOR SELECT
USING (public.is_admin(auth.uid()));

-- Public can view basic vendor info (for product pages)
CREATE POLICY "Public can view vendor users"
ON public.users FOR SELECT
USING (
    role = 'vendor' 
    AND EXISTS (
        SELECT 1 FROM public.vendors 
        WHERE vendors.user_id = users.id 
        AND vendors.status = 'active'
    )
);

-- =====================================================
-- VENDORS TABLE POLICIES
-- =====================================================

-- Vendors can view their own vendor record
CREATE POLICY "Vendors can view own vendor"
ON public.vendors FOR SELECT
USING (
    user_id = auth.uid()
    OR public.user_has_vendor_access(auth.uid(), id)
);

-- Vendors can update their own vendor record
CREATE POLICY "Vendors can update own vendor"
ON public.vendors FOR UPDATE
USING (
    user_id = auth.uid()
    OR public.user_has_vendor_access(auth.uid(), id)
);

-- Vendors can insert their own vendor record (onboarding)
CREATE POLICY "Vendors can create own vendor"
ON public.vendors FOR INSERT
WITH CHECK (user_id = auth.uid());

-- Public can view active vendors
CREATE POLICY "Public can view active vendors"
ON public.vendors FOR SELECT
USING (status = 'active');

-- Admins can do everything
CREATE POLICY "Admins can manage all vendors"
ON public.vendors FOR ALL
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

-- =====================================================
-- VENDOR MEMBERS TABLE POLICIES
-- =====================================================

-- Vendor members can view members of their vendor
CREATE POLICY "Vendor members can view team"
ON public.vendor_members FOR SELECT
USING (
    public.user_has_vendor_access(auth.uid(), vendor_id)
);

-- Vendor owners can manage members
CREATE POLICY "Vendor owners can manage members"
ON public.vendor_members FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM public.vendors
        WHERE vendors.id = vendor_members.vendor_id
        AND vendors.user_id = auth.uid()
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.vendors
        WHERE vendors.id = vendor_members.vendor_id
        AND vendors.user_id = auth.uid()
    )
);

-- Admins can do everything
CREATE POLICY "Admins can manage all vendor members"
ON public.vendor_members FOR ALL
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

-- =====================================================
-- CATEGORIES TABLE POLICIES
-- =====================================================

-- Everyone can view active categories
CREATE POLICY "Public can view active categories"
ON public.categories FOR SELECT
USING (is_active = true);

-- Only admins can manage categories
CREATE POLICY "Admins can manage categories"
ON public.categories FOR ALL
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

-- =====================================================
-- PRODUCTS TABLE POLICIES
-- =====================================================

-- Public can view active products
CREATE POLICY "Public can view active products"
ON public.products FOR SELECT
USING (is_active = true);

-- Vendors can view their own products (including inactive)
CREATE POLICY "Vendors can view own products"
ON public.products FOR SELECT
USING (
    public.user_has_vendor_access(auth.uid(), vendor_id)
);

-- Vendors can manage their own products
CREATE POLICY "Vendors can manage own products"
ON public.products FOR ALL
USING (
    public.user_has_vendor_access(auth.uid(), vendor_id)
)
WITH CHECK (
    public.user_has_vendor_access(auth.uid(), vendor_id)
);

-- Admins can do everything
CREATE POLICY "Admins can manage all products"
ON public.products FOR ALL
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

-- =====================================================
-- PRODUCT VARIANTS TABLE POLICIES
-- =====================================================

-- Public can view variants of active products
CREATE POLICY "Public can view active product variants"
ON public.product_variants FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.products
        WHERE products.id = product_variants.product_id
        AND products.is_active = true
    )
);

-- Vendors can manage variants of their products
CREATE POLICY "Vendors can manage own product variants"
ON public.product_variants FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM public.products
        WHERE products.id = product_variants.product_id
        AND public.user_has_vendor_access(auth.uid(), products.vendor_id)
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.products
        WHERE products.id = product_variants.product_id
        AND public.user_has_vendor_access(auth.uid(), products.vendor_id)
    )
);

-- Admins can do everything
CREATE POLICY "Admins can manage all variants"
ON public.product_variants FOR ALL
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

-- =====================================================
-- ADDRESSES TABLE POLICIES
-- =====================================================

-- Users can view their own addresses
CREATE POLICY "Users can view own addresses"
ON public.addresses FOR SELECT
USING (user_id = auth.uid());

-- Users can manage their own addresses
CREATE POLICY "Users can manage own addresses"
ON public.addresses FOR ALL
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- =====================================================
-- ORDERS TABLE POLICIES
-- =====================================================

-- Customers can view their own orders
CREATE POLICY "Customers can view own orders"
ON public.orders FOR SELECT
USING (customer_id = auth.uid());

-- Customers can create their own orders
CREATE POLICY "Customers can create own orders"
ON public.orders FOR INSERT
WITH CHECK (customer_id = auth.uid());

-- Customers can update their own pending orders (cancel)
CREATE POLICY "Customers can update own pending orders"
ON public.orders FOR UPDATE
USING (
    customer_id = auth.uid()
    AND status = 'pending'
);

-- Vendors can view orders for their vendor
CREATE POLICY "Vendors can view vendor orders"
ON public.orders FOR SELECT
USING (
    public.user_has_vendor_access(auth.uid(), vendor_id)
);

-- Vendors can update orders for their vendor (status updates)
CREATE POLICY "Vendors can update vendor orders"
ON public.orders FOR UPDATE
USING (
    public.user_has_vendor_access(auth.uid(), vendor_id)
)
WITH CHECK (
    public.user_has_vendor_access(auth.uid(), vendor_id)
);

-- Admins can view all orders
CREATE POLICY "Admins can view all orders"
ON public.orders FOR SELECT
USING (public.is_admin(auth.uid()));

-- Admins can update all orders
CREATE POLICY "Admins can update all orders"
ON public.orders FOR UPDATE
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

-- =====================================================
-- ORDER ITEMS TABLE POLICIES
-- =====================================================

-- Customers can view items of their own orders
CREATE POLICY "Customers can view own order items"
ON public.order_items FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.orders
        WHERE orders.id = order_items.order_id
        AND orders.customer_id = auth.uid()
    )
);

-- Vendors can view items of their vendor orders
CREATE POLICY "Vendors can view vendor order items"
ON public.order_items FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.orders
        WHERE orders.id = order_items.order_id
        AND public.user_has_vendor_access(auth.uid(), orders.vendor_id)
    )
);

-- Admins can view all order items
CREATE POLICY "Admins can view all order items"
ON public.order_items FOR SELECT
USING (public.is_admin(auth.uid()));

-- =====================================================
-- PAYMENTS TABLE POLICIES
-- =====================================================

-- Customers can view payments for their own orders
CREATE POLICY "Customers can view own payments"
ON public.payments FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.orders
        WHERE orders.id = payments.order_id
        AND orders.customer_id = auth.uid()
    )
);

-- Vendors can view payments for their vendor orders
CREATE POLICY "Vendors can view vendor payments"
ON public.payments FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.orders
        WHERE orders.id = payments.order_id
        AND public.user_has_vendor_access(auth.uid(), orders.vendor_id)
    )
);

-- Admins can view all payments
CREATE POLICY "Admins can view all payments"
ON public.payments FOR SELECT
USING (public.is_admin(auth.uid()));

-- Only system (via Edge Functions) can insert/update payments
-- This is handled via service role key in Edge Functions

-- =====================================================
-- REVIEWS TABLE POLICIES
-- =====================================================

-- Public can view approved reviews
CREATE POLICY "Public can view approved reviews"
ON public.reviews FOR SELECT
USING (is_approved = true);

-- Customers can view their own reviews (including unapproved)
CREATE POLICY "Customers can view own reviews"
ON public.reviews FOR SELECT
USING (customer_id = auth.uid());

-- Customers can create reviews for their orders
CREATE POLICY "Customers can create reviews"
ON public.reviews FOR INSERT
WITH CHECK (
    customer_id = auth.uid()
    AND EXISTS (
        SELECT 1 FROM public.orders
        WHERE orders.id = reviews.order_id
        AND orders.customer_id = auth.uid()
        AND orders.status = 'delivered'
    )
);

-- Customers can update their own reviews (within time limit)
CREATE POLICY "Customers can update own reviews"
ON public.reviews FOR UPDATE
USING (
    customer_id = auth.uid()
    AND created_at > NOW() - INTERVAL '7 days' -- Allow edits within 7 days
);

-- Vendors can respond to reviews for their products
CREATE POLICY "Vendors can respond to reviews"
ON public.reviews FOR UPDATE
USING (
    EXISTS (
        SELECT 1 FROM public.products
        WHERE products.id = reviews.product_id
        AND public.user_has_vendor_access(auth.uid(), products.vendor_id)
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.products
        WHERE products.id = reviews.product_id
        AND public.user_has_vendor_access(auth.uid(), products.vendor_id)
    )
);

-- Admins can manage all reviews
CREATE POLICY "Admins can manage all reviews"
ON public.reviews FOR ALL
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

-- =====================================================
-- AUDIT LOGS TABLE POLICIES
-- =====================================================

-- Users can view their own audit logs
CREATE POLICY "Users can view own audit logs"
ON public.audit_logs FOR SELECT
USING (user_id = auth.uid());

-- Admins can view all audit logs
CREATE POLICY "Admins can view all audit logs"
ON public.audit_logs FOR SELECT
USING (public.is_admin(auth.uid()));

-- Only system (via Edge Functions) can insert audit logs
-- This is handled via service role key in Edge Functions

