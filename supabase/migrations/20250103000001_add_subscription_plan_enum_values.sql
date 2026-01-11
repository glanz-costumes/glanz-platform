-- =====================================================
-- Add Subscription Plan Enum Values
-- =====================================================
-- This migration MUST be run FIRST, separately from the main migration
-- Run this in Supabase SQL Editor and wait for it to complete before running the next migration
-- =====================================================

-- Add new subscription plan enum values
-- PostgreSQL requires these to be committed before they can be used in updates

DO $$ 
BEGIN
    -- Add 'free' enum value
    IF NOT EXISTS (
        SELECT 1 FROM pg_enum 
        WHERE enumlabel = 'free' 
        AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'subscription_plan')
    ) THEN
        ALTER TYPE subscription_plan ADD VALUE 'free';
    END IF;
    
    -- Add 'base' enum value
    IF NOT EXISTS (
        SELECT 1 FROM pg_enum 
        WHERE enumlabel = 'base' 
        AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'subscription_plan')
    ) THEN
        ALTER TYPE subscription_plan ADD VALUE 'base';
    END IF;
    
    -- Add 'growth' enum value
    IF NOT EXISTS (
        SELECT 1 FROM pg_enum 
        WHERE enumlabel = 'growth' 
        AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'subscription_plan')
    ) THEN
        ALTER TYPE subscription_plan ADD VALUE 'growth';
    END IF;
END $$;
