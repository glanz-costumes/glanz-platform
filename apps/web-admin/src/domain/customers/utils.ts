/**
 * Customer Domain Utilities
 * Formatting and utility functions for customer module
 */

/**
 * Format currency amount in INR
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format date to readable string
 */
export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Get customer initials for avatar
 */
export function getCustomerInitials(customer: { full_name: string | null; email: string }): string {
  if (customer.full_name) {
    return customer.full_name[0].toUpperCase();
  }
  if (customer.email) {
    return customer.email[0].toUpperCase();
  }
  return "C";
}
