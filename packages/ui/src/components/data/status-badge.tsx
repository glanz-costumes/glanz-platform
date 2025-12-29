/**
 * StatusBadge - Status indicator badge
 * 
 * Used for order status, vendor status, etc.
 */

import * as React from "react";
import { Badge, BadgeProps } from "../badge";
import { cn } from "../../lib/utils";

export type StatusVariant =
  | "pending"
  | "active"
  | "success"
  | "warning"
  | "error"
  | "inactive"
  | "cancelled";

export interface StatusBadgeProps extends Omit<BadgeProps, "variant"> {
  status: StatusVariant;
  label?: string;
}

const statusConfig: Record<
  StatusVariant,
  { variant: BadgeProps["variant"]; defaultLabel: string }
> = {
  pending: { variant: "outline", defaultLabel: "Pending" },
  active: { variant: "success", defaultLabel: "Active" },
  success: { variant: "success", defaultLabel: "Success" },
  warning: { variant: "warning", defaultLabel: "Warning" },
  error: { variant: "destructive", defaultLabel: "Error" },
  inactive: { variant: "outline", defaultLabel: "Inactive" },
  cancelled: { variant: "destructive", defaultLabel: "Cancelled" },
};

const StatusBadge = React.forwardRef<HTMLDivElement, StatusBadgeProps>(
  ({ status, label, className, ...props }, ref) => {
    const config = statusConfig[status];

    return (
      <div ref={ref}>
        <Badge
          variant={config.variant}
          className={cn(className)}
          {...props}
        >
          {label || config.defaultLabel}
        </Badge>
      </div>
    );
  }
);
StatusBadge.displayName = "StatusBadge";

export { StatusBadge };

