/**
 * Payment Status Badge Component
 * Displays payment status with gateway information
 * Optimized with React.memo for performance
 */

import React from "react";
import type { Order } from "./types";

interface PaymentStatusBadgeProps {
  payment: Order["payments"][0] | null;
}

const PAYMENT_STATUS_COLORS: Record<string, { bg: string; color: string }> = {
  completed: { bg: "var(--admin-success-light)", color: "var(--admin-success-dark)" },
  pending: { bg: "var(--admin-warning-light)", color: "var(--admin-warning-dark)" },
  processing: { bg: "var(--admin-info-light)", color: "var(--admin-info-dark)" },
  failed: { bg: "var(--admin-error-light)", color: "var(--admin-error-dark)" },
  refunded: { bg: "var(--admin-error-light)", color: "var(--admin-error-dark)" },
} as const;

export const PaymentStatusBadge = React.memo<PaymentStatusBadgeProps>(({ payment }) => {
  if (!payment) {
  return (
    <span
      className="inline-flex items-center px-2.5 py-1 rounded text-xs font-medium"
      style={{ background: "var(--admin-bg-secondary)", color: "var(--admin-text-muted)" }}
      aria-label="No payment"
    >
      No Payment
    </span>
  );
  }

  const colors = PAYMENT_STATUS_COLORS[payment.status] || { bg: "var(--admin-bg)", color: "var(--admin-text)" };
  const displayName = payment.status.charAt(0).toUpperCase() + payment.status.slice(1);

  return (
    <div className="flex flex-col gap-1">
      <span
        className="inline-flex items-center px-2.5 py-1 rounded text-xs font-medium w-fit"
        style={{ background: colors.bg, color: colors.color }}
        aria-label={`Payment status: ${displayName}`}
      >
        {displayName}
      </span>
      {payment.gateway === "razorpay" && payment.gateway_payment_id && (
        <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
          Razorpay
        </span>
      )}
      {payment.gateway === "cash_on_delivery" && (
        <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
          COD
        </span>
      )}
    </div>
  );
});

PaymentStatusBadge.displayName = "PaymentStatusBadge";
