/**
 * Vendor Domain Utilities
 * Formatting and utility functions for vendor module
 */

import type { PendingOrder } from "./types";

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
 * Calculate settlement amount from selected orders
 */
export function calculateSettlementAmount(orders: PendingOrder[], selectedOrderIds: Set<string>): {
  vendorOwes: number;
  adminOwes: number;
  netAmount: number;
} {
  let vendorOwes = 0;
  let adminOwes = 0;

  orders.forEach((order) => {
    if (selectedOrderIds.has(order.id)) {
      if (order.is_cod) {
        vendorOwes += order.display_amount;
      } else {
        adminOwes += order.display_amount;
      }
    }
  });

  const netAmount = vendorOwes - adminOwes;

  return {
    vendorOwes,
    adminOwes,
    netAmount,
  };
}

/**
 * Get date range for preset
 */
export function getDateRangeForPreset(preset: string): { from: string; to: string } {
  const today = new Date();
  today.setHours(23, 59, 59, 999);

  switch (preset) {
    case "today": {
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      return {
        from: startOfToday.toISOString().split("T")[0],
        to: today.toISOString().split("T")[0],
      };
    }
    case "week": {
      const startOfWeek = new Date(today);
      startOfWeek.setDate(today.getDate() - 7);
      startOfWeek.setHours(0, 0, 0, 0);
      return {
        from: startOfWeek.toISOString().split("T")[0],
        to: today.toISOString().split("T")[0],
      };
    }
    case "month": {
      const startOfMonth = new Date(today);
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);
      return {
        from: startOfMonth.toISOString().split("T")[0],
        to: today.toISOString().split("T")[0],
      };
    }
    case "all":
    default:
      return {
        from: "",
        to: "",
      };
  }
}
