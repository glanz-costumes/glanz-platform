/**
 * Order Status Badge Component
 * Displays order status with appropriate color coding
 * Optimized with React.memo for performance
 */

import React from "react";

interface OrderStatusBadgeProps {
  status: string;
}

const STATUS_COLORS: Record<string, { bg: string; color: string }> = {
  pending: { bg: "var(--admin-warning-light)", color: "var(--admin-warning-dark)" },
  placed: { bg: "var(--admin-info-light)", color: "var(--admin-info-dark)" },
  confirmed: { bg: "var(--admin-info-light)", color: "var(--admin-info-dark)" },
  processing: { bg: "var(--admin-info-light)", color: "var(--admin-info-dark)" },
  shipped: { bg: "var(--admin-success-light)", color: "var(--admin-success-dark)" },
  delivered: { bg: "var(--admin-success-light)", color: "var(--admin-success-dark)" },
  cancelled: { bg: "var(--admin-error-light)", color: "var(--admin-error-dark)" },
  returned: { bg: "var(--admin-error-light)", color: "var(--admin-error-dark)" },
  refunded: { bg: "var(--admin-error-light)", color: "var(--admin-error-dark)" },
} as const;

export const OrderStatusBadge = React.memo<OrderStatusBadgeProps>(({ status }) => {
  const colors = STATUS_COLORS[status] || { bg: "var(--admin-bg)", color: "var(--admin-text)" };
  const displayName = status.charAt(0).toUpperCase() + status.slice(1);

  return (
    <span
      className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium"
      style={{ background: colors.bg, color: colors.color }}
      aria-label={`Order status: ${displayName}`}
    >
      {displayName}
    </span>
  );
});

OrderStatusBadge.displayName = "OrderStatusBadge";
