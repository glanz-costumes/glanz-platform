/**
 * Commission Calculator Utility
 * =====================================================
 * Calculates commission based on vendor subscription plan and payment method
 * Commission rates are IMMUTABLE and must match the matrix at order creation time
 * =====================================================
 */

import { SubscriptionPlan } from "@glanz/contracts";

/**
 * Payment method types
 */
export type PaymentMethod = "upi" | "bank" | "cod" | "razorpay" | "stripe" | "cash_on_delivery";

/**
 * Commission calculation result
 */
export interface CommissionCalculation {
    commissionRate: number; // Percentage (e.g., 10.00 for 10%)
    commissionAmount: number; // Absolute amount
    vendorPayable: number; // Amount vendor receives (total - commission)
}

/**
 * Commission Matrix
 * This matrix defines commission rates based on subscription plan and payment method
 * 
 * Basic Plan:
 *   - UPI: 10%
 *   - Bank: 10%
 *   - COD: 10%
 * 
 * Pro Plan:
 *   - UPI: 7%
 *   - Bank: 7%
 *   - COD: 7%
 * 
 * Enterprise Plan:
 *   - UPI: 5%
 *   - Bank: 0%
 *   - COD: 0%
 */
const COMMISSION_MATRIX: Record<
    SubscriptionPlan.BASIC | SubscriptionPlan.PRO | SubscriptionPlan.ENTERPRISE,
    Record<PaymentMethod, number>
> = {
    [SubscriptionPlan.BASIC]: {
        upi: 10.00,
        bank: 10.00,
        cod: 10.00,
        razorpay: 10.00, // Treated as UPI
        stripe: 10.00, // Treated as UPI
        cash_on_delivery: 10.00, // Same as COD
    },
    [SubscriptionPlan.PRO]: {
        upi: 7.00,
        bank: 7.00,
        cod: 7.00,
        razorpay: 7.00, // Treated as UPI
        stripe: 7.00, // Treated as UPI
        cash_on_delivery: 7.00, // Same as COD
    },
    [SubscriptionPlan.ENTERPRISE]: {
        upi: 5.00,
        bank: 0.00,
        cod: 0.00,
        razorpay: 5.00, // Treated as UPI
        stripe: 5.00, // Treated as UPI
        cash_on_delivery: 0.00, // Same as COD
    },
};

/**
 * Normalize payment method to standard types
 * Maps various payment method strings to standard types
 */
function normalizePaymentMethod(method: string | null | undefined): PaymentMethod {
    if (!method) return "cod";
    
    const normalized = method.toLowerCase().trim();
    
    // UPI methods
    if (["upi", "razorpay", "stripe", "paytm", "phonepe", "googlepay", "gpay"].includes(normalized)) {
        return "upi";
    }
    
    // Bank transfer methods
    if (["bank", "bank_transfer", "neft", "rtgs", "imps"].includes(normalized)) {
        return "bank";
    }
    
    // COD methods
    if (["cod", "cash_on_delivery", "cash", "cashondelivery"].includes(normalized)) {
        return "cod";
    }
    
    // Default to COD if unknown
    return "cod";
}

/**
 * Normalize subscription plan to enum values
 * Handles various input formats and maps them to standard enum values
 */
function normalizeSubscriptionPlan(plan: SubscriptionPlan | string | null | undefined): SubscriptionPlan.BASIC | SubscriptionPlan.PRO | SubscriptionPlan.ENTERPRISE {
    if (!plan) return SubscriptionPlan.BASIC;
    
    const normalized = plan.toLowerCase().trim();
    
    // Map to standard values
    if (["basic", "free"].includes(normalized)) {
        return SubscriptionPlan.BASIC;
    }
    
    if (["pro", "base"].includes(normalized)) {
        return SubscriptionPlan.PRO;
    }
    
    if (["enterprise", "growth"].includes(normalized)) {
        return SubscriptionPlan.ENTERPRISE;
    }
    
    // Default to BASIC if unknown
    return SubscriptionPlan.BASIC;
}

/**
 * Calculate commission for an order
 * 
 * @param totalAmount - Total order amount
 * @param subscriptionPlan - Vendor's subscription plan at order time
 * @param paymentMethod - Payment method used for the order
 * @returns Commission calculation result
 */
export function calculateCommission(
    totalAmount: number,
    subscriptionPlan: SubscriptionPlan | string | null | undefined,
    paymentMethod: string | null | undefined
): CommissionCalculation {
    // Validate inputs
    if (totalAmount < 0) {
        throw new Error("Total amount cannot be negative");
    }
    
    // Normalize inputs
    const normalizedPlan = normalizeSubscriptionPlan(subscriptionPlan);
    const normalizedPaymentMethod = normalizePaymentMethod(paymentMethod);
    
    // Get commission rate from matrix
    const commissionRate = COMMISSION_MATRIX[normalizedPlan][normalizedPaymentMethod];
    
    // Calculate commission amount
    const commissionAmount = (totalAmount * commissionRate) / 100;
    
    // Calculate vendor payable (round to 2 decimal places)
    const vendorPayable = Math.round((totalAmount - commissionAmount) * 100) / 100;
    
    return {
        commissionRate: Math.round(commissionRate * 100) / 100, // Round to 2 decimal places
        commissionAmount: Math.round(commissionAmount * 100) / 100,
        vendorPayable,
    };
}

/**
 * Calculate vendor payable amount
 * 
 * @param totalAmount - Total order amount
 * @param subscriptionPlan - Vendor's subscription plan at order time
 * @param paymentMethod - Payment method used for the order
 * @returns Vendor payable amount (total - commission)
 */
export function calculateVendorPayable(
    totalAmount: number,
    subscriptionPlan: SubscriptionPlan | string | null | undefined,
    paymentMethod: string | null | undefined
): number {
    const calculation = calculateCommission(totalAmount, subscriptionPlan, paymentMethod);
    return calculation.vendorPayable;
}

/**
 * Get commission rate for a plan and payment method
 * 
 * @param subscriptionPlan - Vendor's subscription plan
 * @param paymentMethod - Payment method
 * @returns Commission rate percentage
 */
export function getCommissionRate(
    subscriptionPlan: SubscriptionPlan | string | null | undefined,
    paymentMethod: string | null | undefined
): number {
    const normalizedPlan = normalizeSubscriptionPlan(subscriptionPlan);
    const normalizedPaymentMethod = normalizePaymentMethod(paymentMethod);
    
    return COMMISSION_MATRIX[normalizedPlan][normalizedPaymentMethod];
}

/**
 * Get commission matrix (for display/reference)
 * 
 * @returns The complete commission matrix
 */
export function getCommissionMatrix(): typeof COMMISSION_MATRIX {
    return { ...COMMISSION_MATRIX };
}

/**
 * Validate commission calculation
 * Ensures commission amount + vendor payable = total amount (with rounding tolerance)
 * 
 * @param totalAmount - Total order amount
 * @param commissionAmount - Calculated commission amount
 * @param vendorPayable - Calculated vendor payable
 * @returns true if calculation is valid
 */
export function validateCommissionCalculation(
    totalAmount: number,
    commissionAmount: number,
    vendorPayable: number
): boolean {
    const calculatedTotal = commissionAmount + vendorPayable;
    const difference = Math.abs(totalAmount - calculatedTotal);
    const tolerance = 0.01; // Allow 1 paisa tolerance for rounding
    
    return difference <= tolerance;
}
