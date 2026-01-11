-- =====================================================
-- Fix Settlement payment_method CHECK Constraint
-- =====================================================
-- This migration ensures the payment_method constraint
-- allows exactly the values we expect: bank_transfer, upi, neft, rtgs, imps, cash, cheque, other
-- =====================================================

-- Drop the existing constraint if it exists
-- Try the known constraint name first (from error message)
ALTER TABLE public.settlements DROP CONSTRAINT IF EXISTS settlements_payment_method_check;

-- Also try to find and drop any CHECK constraint that references payment_method
-- This handles cases where the constraint name might be different
DO $$
DECLARE
    constraint_rec RECORD;
BEGIN
    FOR constraint_rec IN
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'public.settlements'::regclass
        AND contype = 'c'
        AND (conname LIKE '%payment_method%' OR pg_get_constraintdef(oid) LIKE '%payment_method%')
    LOOP
        EXECUTE format('ALTER TABLE public.settlements DROP CONSTRAINT IF EXISTS %I', constraint_rec.conname);
        RAISE NOTICE 'Dropped constraint: %', constraint_rec.conname;
    END LOOP;
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Error finding constraints: %', SQLERRM;
END $$;

-- Recreate the constraint with explicit values
-- Note: We allow NULL for backward compatibility (settlements created before this requirement)
-- But when a value is provided, it must be one of the allowed values
ALTER TABLE public.settlements
ADD CONSTRAINT settlements_payment_method_check
CHECK (
  payment_method IS NULL 
  OR payment_method IN (
    'bank_transfer',
    'upi',
    'neft',
    'rtgs',
    'imps',
    'cash',
    'cheque',
    'other'
  )
);

-- Add comment to clarify the constraint
COMMENT ON CONSTRAINT settlements_payment_method_check ON public.settlements IS 
'Ensures payment_method is one of the allowed values: bank_transfer, upi, neft, rtgs, imps, cash, cheque, other. NULL is allowed for backward compatibility.';
