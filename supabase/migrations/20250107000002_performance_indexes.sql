-- =====================================================
-- Performance Indexes Migration
-- =====================================================
-- Date: 2025-01-07
-- Purpose: Add critical indexes for high-speed queries
-- =====================================================

-- =====================================================
-- Orders Table Indexes
-- =====================================================
-- Most common queries: filter by vendor, status, date range
CREATE INDEX IF NOT EXISTS idx_orders_vendor_id ON public.orders(vendor_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON public.orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_settlement_id ON public.orders(settlement_id) WHERE settlement_id IS NOT NULL;
-- Composite index for vendor dashboard queries
CREATE INDEX IF NOT EXISTS idx_orders_vendor_status_date ON public.orders(vendor_id, status, created_at DESC);
-- Index for settlement queries
CREATE INDEX IF NOT EXISTS idx_orders_settlement_status ON public.orders(settlement_status) WHERE settlement_status IS NOT NULL;

-- =====================================================
-- Order Items Table Indexes
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON public.order_items(product_id);
-- Composite for order detail queries
CREATE INDEX IF NOT EXISTS idx_order_items_order_product ON public.order_items(order_id, product_id);

-- =====================================================
-- Products Table Indexes
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_products_vendor_id ON public.products(vendor_id);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_status ON public.products(status) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_products_created_at ON public.products(created_at DESC);
-- Composite for vendor product listing
CREATE INDEX IF NOT EXISTS idx_products_vendor_status ON public.products(vendor_id, status, created_at DESC);
-- Text search index (if using full-text search)
-- CREATE INDEX IF NOT EXISTS idx_products_name_search ON public.products USING gin(to_tsvector('english', name));

-- =====================================================
-- Payments Table Indexes
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_payments_order_id ON public.payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_created_at ON public.payments(created_at DESC);

-- =====================================================
-- Settlements Table Indexes
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_settlements_vendor_id ON public.settlements(vendor_id);
CREATE INDEX IF NOT EXISTS idx_settlements_status ON public.settlements(settlement_status);
CREATE INDEX IF NOT EXISTS idx_settlements_created_at ON public.settlements(created_at DESC);
-- Composite for vendor settlement history
CREATE INDEX IF NOT EXISTS idx_settlements_vendor_status_date ON public.settlements(vendor_id, settlement_status, created_at DESC);

-- =====================================================
-- Vendor Members Table Indexes
-- =====================================================
-- Critical for RLS: derive vendor context from user_id
CREATE INDEX IF NOT EXISTS idx_vendor_members_user_id ON public.vendor_members(user_id);
CREATE INDEX IF NOT EXISTS idx_vendor_members_vendor_id ON public.vendor_members(vendor_id);
-- Composite for user-vendor lookup (most common query)
CREATE INDEX IF NOT EXISTS idx_vendor_members_user_vendor ON public.vendor_members(user_id, vendor_id);

-- =====================================================
-- Users Table Indexes
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users(role);
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users(email);

-- =====================================================
-- Audit Logs Table Indexes
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON public.audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource_type ON public.audit_logs(resource_type);
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource_id ON public.audit_logs(resource_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
-- Composite for common audit queries
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource_lookup ON public.audit_logs(resource_type, resource_id, created_at DESC);

-- =====================================================
-- Migration Complete
-- =====================================================
