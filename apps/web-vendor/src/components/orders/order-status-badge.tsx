/**
 * Order Status Badge Component
 * Displays order status with color coding and icon
 */

"use client";

import * as React from "react";
import type { OrderStatus } from "@/domain/orders";

interface OrderStatusBadgeProps {
    status: OrderStatus;
    size?: "sm" | "md" | "lg";
    showIcon?: boolean;
}

// Status configuration with colors and icons
const STATUS_CONFIG: Record<
    OrderStatus,
    {
        label: string;
        bgColor: string;
        textColor: string;
        borderColor: string;
    }
> = {
    pending: {
        label: "Placed",
        bgColor: "rgba(245, 158, 11, 0.1)",
        textColor: "#d97706",
        borderColor: "rgba(245, 158, 11, 0.3)",
    },
    placed: {
        label: "Placed",
        bgColor: "rgba(249, 115, 22, 0.1)",
        textColor: "#ea580c",
        borderColor: "rgba(249, 115, 22, 0.3)",
    },
    confirmed: {
        label: "Confirmed",
        bgColor: "rgba(59, 130, 246, 0.1)",
        textColor: "#2563eb",
        borderColor: "rgba(59, 130, 246, 0.3)",
    },
    processing: {
        label: "Processing",
        bgColor: "rgba(139, 92, 246, 0.1)",
        textColor: "#7c3aed",
        borderColor: "rgba(139, 92, 246, 0.3)",
    },
    shipped: {
        label: "Shipped",
        bgColor: "rgba(99, 102, 241, 0.1)",
        textColor: "#4f46e5",
        borderColor: "rgba(99, 102, 241, 0.3)",
    },
    delivered: {
        label: "Delivered",
        bgColor: "rgba(34, 197, 94, 0.1)",
        textColor: "#16a34a",
        borderColor: "rgba(34, 197, 94, 0.3)",
    },
    cancelled: {
        label: "Cancelled",
        bgColor: "rgba(239, 68, 68, 0.1)",
        textColor: "#dc2626",
        borderColor: "rgba(239, 68, 68, 0.3)",
    },
    returned: {
        label: "Returned",
        bgColor: "rgba(249, 115, 22, 0.1)",
        textColor: "#ea580c",
        borderColor: "rgba(249, 115, 22, 0.3)",
    },
    refunded: {
        label: "Refunded",
        bgColor: "rgba(107, 114, 128, 0.1)",
        textColor: "#4b5563",
        borderColor: "rgba(107, 114, 128, 0.3)",
    },
};

// Size classes
const SIZE_CLASSES = {
    sm: "px-2 py-0.5 text-xs",
    md: "px-2.5 py-1 text-sm",
    lg: "px-3 py-1.5 text-base",
};

// Status icons
function StatusIcon({ status, size }: { status: OrderStatus; size: "sm" | "md" | "lg" }) {
    const iconSize = size === "sm" ? "w-3 h-3" : size === "md" ? "w-4 h-4" : "w-5 h-5";

    const icons: Record<OrderStatus, React.ReactNode> = {
        pending: (
            <svg className={iconSize} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
            </svg>
        ),
        placed: (
            <svg className={iconSize} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
                />
            </svg>
        ),
        confirmed: (
            <svg className={iconSize} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
        ),
        processing: (
            <svg className={iconSize} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
            </svg>
        ),
        shipped: (
            <svg className={iconSize} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1V9m0 7h6a1 1 0 001-1v-4a1 1 0 00-.293-.707l-2-2A1 1 0 0016.586 8H13"
                />
            </svg>
        ),
        delivered: (
            <svg className={iconSize} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
            </svg>
        ),
        cancelled: (
            <svg className={iconSize} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
            </svg>
        ),
        returned: (
            <svg className={iconSize} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"
                />
            </svg>
        ),
        refunded: (
            <svg className={iconSize} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
            </svg>
        ),
    };

    return icons[status] || null;
}

export function OrderStatusBadge({ status, size = "md", showIcon = true }: OrderStatusBadgeProps) {
    const config = STATUS_CONFIG[status];

    if (!config) {
        return null;
    }

    return (
        <span
            className={`inline-flex items-center gap-1.5 font-medium rounded-full border ${SIZE_CLASSES[size]}`}
            style={{
                backgroundColor: config.bgColor,
                color: config.textColor,
                borderColor: config.borderColor,
            }}
        >
            {showIcon && <StatusIcon status={status} size={size} />}
            {config.label}
        </span>
    );
}

// Payment status badge
interface PaymentStatusBadgeProps {
    status: "pending" | "processing" | "completed" | "failed" | "refunded";
    size?: "sm" | "md" | "lg";
}

const PAYMENT_STATUS_CONFIG: Record<
    string,
    {
        label: string;
        bgColor: string;
        textColor: string;
        borderColor: string;
    }
> = {
    pending: {
        label: "Pending",
        bgColor: "rgba(245, 158, 11, 0.1)",
        textColor: "#d97706",
        borderColor: "rgba(245, 158, 11, 0.3)",
    },
    processing: {
        label: "Processing",
        bgColor: "rgba(59, 130, 246, 0.1)",
        textColor: "#2563eb",
        borderColor: "rgba(59, 130, 246, 0.3)",
    },
    completed: {
        label: "Paid",
        bgColor: "rgba(34, 197, 94, 0.1)",
        textColor: "#16a34a",
        borderColor: "rgba(34, 197, 94, 0.3)",
    },
    failed: {
        label: "Failed",
        bgColor: "rgba(239, 68, 68, 0.1)",
        textColor: "#dc2626",
        borderColor: "rgba(239, 68, 68, 0.3)",
    },
    refunded: {
        label: "Refunded",
        bgColor: "rgba(107, 114, 128, 0.1)",
        textColor: "#4b5563",
        borderColor: "rgba(107, 114, 128, 0.3)",
    },
};

export function PaymentStatusBadge({ status, size = "md" }: PaymentStatusBadgeProps) {
    const config = PAYMENT_STATUS_CONFIG[status];

    if (!config) {
        return null;
    }

    return (
        <span
            className={`inline-flex items-center font-medium rounded-full border ${SIZE_CLASSES[size]}`}
            style={{
                backgroundColor: config.bgColor,
                color: config.textColor,
                borderColor: config.borderColor,
            }}
        >
            {config.label}
        </span>
    );
}
