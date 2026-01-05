/**
 * Validation Utilities for Store Management
 * Shared validation functions that can be used both client-side and server-side
 */

// Regex Patterns
export const PHONE_REGEX = /^(\+91[\-\s]?)?0?[6-9]\d{9}$/;
export const PINCODE_REGEX = /^[1-9][0-9]{5}$/;
export const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
export const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
export const BANK_ACCOUNT_REGEX = /^\d{9,18}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface ValidationResult {
    valid: boolean;
    error?: string;
}

/**
 * Validate GST Number (India)
 * Format: 29ABCDE1234F1Z5 (15 alphanumeric)
 */
export function validateGST(gst: string): ValidationResult {
    if (!gst) return { valid: true };
    if (!GST_REGEX.test(gst)) {
        return { valid: false, error: "Invalid GST format. Example: 29ABCDE1234F1Z5" };
    }
    return { valid: true };
}

/**
 * Validate PAN Number (India)
 * Format: ABCDE1234F (10 alphanumeric)
 */
export function validatePAN(pan: string): ValidationResult {
    if (!pan) return { valid: true };
    if (!PAN_REGEX.test(pan)) {
        return { valid: false, error: "Invalid PAN format. Example: ABCDE1234F" };
    }
    return { valid: true };
}

/**
 * Validate IFSC Code (India)
 * Format: SBIN0001234 (11 alphanumeric, 5th char is 0)
 */
export function validateIFSC(ifsc: string): ValidationResult {
    if (!ifsc) return { valid: true };
    if (!IFSC_REGEX.test(ifsc)) {
        return { valid: false, error: "Invalid IFSC format. Example: SBIN0001234" };
    }
    return { valid: true };
}

/**
 * Validate Indian Phone Number
 * Format: +91 98765 43210 or 9876543210 (10 digits starting with 6-9)
 */
export function validateIndianPhone(phone: string): ValidationResult {
    if (!phone) return { valid: true };
    if (!PHONE_REGEX.test(phone)) {
        return { valid: false, error: "Invalid phone format. Use 10 digits starting with 6-9" };
    }
    return { valid: true };
}

/**
 * Validate Indian Pincode
 * Format: 6 digits, first digit not 0
 */
export function validatePincode(pincode: string): ValidationResult {
    if (!pincode) return { valid: true };
    if (!PINCODE_REGEX.test(pincode)) {
        return { valid: false, error: "Invalid pincode. Must be 6 digits" };
    }
    return { valid: true };
}

/**
 * Validate Email Address
 */
export function validateEmail(email: string): ValidationResult {
    if (!email) return { valid: true };
    if (!EMAIL_REGEX.test(email)) {
        return { valid: false, error: "Invalid email address format" };
    }
    return { valid: true };
}

/**
 * Validate Bank Account Number
 * Format: 9-18 digits
 */
export function validateBankAccount(accountNumber: string): ValidationResult {
    if (!accountNumber) return { valid: true };
    if (!BANK_ACCOUNT_REGEX.test(accountNumber)) {
        return { valid: false, error: "Invalid account number. Must be 9-18 digits" };
    }
    return { valid: true };
}
