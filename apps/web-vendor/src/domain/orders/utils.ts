/**
 * Orders Domain - Utility Functions
 */

/**
 * Valid status transitions for vendor orders
 * Enforces proper workflow: must be shipped before delivered
 */
export const VALID_STATUS_TRANSITIONS: Record<string, string[]> = {
    pending: ["placed", "confirmed", "processing", "cancelled"],
    placed: ["confirmed", "processing", "cancelled"],
    confirmed: ["processing", "cancelled"],
    processing: ["shipped", "cancelled"],
    shipped: ["delivered", "returned", "cancelled"],
    delivered: ["returned"],
    cancelled: [],
    returned: ["refunded"],
    refunded: [],
};

/**
 * Validate if a status transition is allowed
 */
export function isValidStatusTransition(currentStatus: string, newStatus: string): boolean {
    const validNextStatuses = VALID_STATUS_TRANSITIONS[currentStatus] || [];
    return validNextStatuses.includes(newStatus);
}

/**
 * Format currency amount in INR
 */
export function formatCurrency(amount: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(amount);
}

/**
 * Format currency with decimals
 */
export function formatCurrencyWithDecimals(amount: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);
}

/**
 * Format date to readable string
 */
export function formatDate(dateString: string | null): string {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-IN", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

/**
 * Get status color for UI
 */
export function getStatusColor(status: string): string {
    const statusColors: Record<string, string> = {
        pending: "yellow",
        placed: "orange",
        confirmed: "blue",
        processing: "purple",
        shipped: "indigo",
        delivered: "green",
        cancelled: "red",
        returned: "orange",
        refunded: "gray",
    };
    return statusColors[status] || "gray";
}
