/**
 * Order Timeline Component
 * Displays order status history as a visual timeline
 */

"use client";

import * as React from "react";
import type { OrderWithRelations, OrderStatus } from "@/domain/orders";

interface OrderTimelineProps {
    order: OrderWithRelations;
}

interface TimelineEvent {
    status: OrderStatus;
    label: string;
    timestamp: string | null;
    isCompleted: boolean;
    isCurrent: boolean;
}

// Status order for timeline
const STATUS_ORDER: OrderStatus[] = [
    "pending",
    "placed",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
];

// Alternative flows
const CANCELLED_STATUSES: OrderStatus[] = ["cancelled"];
const RETURN_STATUSES: OrderStatus[] = ["returned", "refunded"];

// Format date
function formatDate(dateString: string | null): string {
    if (!dateString) return "";
    return new Date(dateString).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

// Get status label
function getStatusLabel(status: OrderStatus): string {
    const labels: Record<OrderStatus, string> = {
        pending: "Pending",
        placed: "Order Placed",
        confirmed: "Order Confirmed",
        processing: "Processing",
        shipped: "Shipped",
        delivered: "Delivered",
        cancelled: "Cancelled",
        returned: "Returned",
        refunded: "Refunded",
    };
    return labels[status];
}

// Get timestamp for status
function getTimestampForStatus(order: OrderWithRelations, status: OrderStatus): string | null {
    switch (status) {
        case "pending":
            return order.created_at;
        case "placed":
            // Use updated_at if status is at least placed
            return order.status !== "pending" ? order.updated_at : null;
        case "confirmed":
            // If we have a sequence, usually we'd want specific timestamps, but for now fallback to updated_at
            // if the status has progressed past this point or matches it exactly.
            const statusOrder = ["pending", "placed", "confirmed", "processing", "shipped", "delivered"];
            const currentIdx = statusOrder.indexOf(order.status);
            const targetIdx = statusOrder.indexOf(status);
            return currentIdx >= targetIdx ? order.updated_at : null;
        case "shipped":
            return order.shipped_at;
        case "delivered":
            return order.delivered_at;
        default:
            return null;
    }
}

// Status icon
function StatusIcon({
    status,
    isCompleted,
    isCurrent,
}: {
    status: OrderStatus;
    isCompleted: boolean;
    isCurrent: boolean;
}) {
    const baseClass = "w-8 h-8 rounded-full flex items-center justify-center";

    if (isCompleted) {
        return (
            <div className={`${baseClass} bg-green-500`}>
                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
            </div>
        );
    }

    if (isCurrent) {
        // Different colors for terminal states
        if (status === "cancelled") {
            return (
                <div className={`${baseClass} bg-red-500`}>
                    <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </div>
            );
        }
        if (status === "returned" || status === "refunded") {
            return (
                <div className={`${baseClass} bg-orange-500`}>
                    <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"
                        />
                    </svg>
                </div>
            );
        }

        return (
            <div className={`${baseClass} bg-blue-500 animate-pulse`}>
                <div className="w-3 h-3 rounded-full bg-white" />
            </div>
        );
    }

    return <div className={`${baseClass} bg-gray-200`} />;
}

export function OrderTimeline({ order }: OrderTimelineProps) {
    const currentStatus = order.status;

    // Build timeline events based on current status
    let timelineStatuses: OrderStatus[] = [];

    if (CANCELLED_STATUSES.includes(currentStatus)) {
        // Show path until cancelled
        timelineStatuses = ["pending", "cancelled"];
    } else if (RETURN_STATUSES.includes(currentStatus)) {
        // Show full path plus return status
        timelineStatuses = [...STATUS_ORDER, currentStatus];
    } else {
        // Normal flow
        timelineStatuses = STATUS_ORDER;
    }

    const currentIndex = timelineStatuses.indexOf(currentStatus);

    const events: TimelineEvent[] = timelineStatuses.map((status, index) => ({
        status,
        label: getStatusLabel(status),
        timestamp: getTimestampForStatus(order, status),
        isCompleted: index < currentIndex,
        isCurrent: index === currentIndex,
    }));

    return (
        <div className="space-y-0">
            {events.map((event, index) => (
                <div key={event.status} className="flex gap-4">
                    {/* Icon and line */}
                    <div className="flex flex-col items-center">
                        <StatusIcon
                            status={event.status}
                            isCompleted={event.isCompleted}
                            isCurrent={event.isCurrent}
                        />
                        {index < events.length - 1 && (
                            <div
                                className={`w-0.5 flex-1 min-h-[40px] ${
                                    event.isCompleted ? "bg-green-500" : "bg-gray-200"
                                }`}
                            />
                        )}
                    </div>

                    {/* Content */}
                    <div className="pb-6">
                        <p
                            className={`font-medium ${
                                event.isCompleted || event.isCurrent ? "text-gray-900" : "text-gray-400"
                            }`}
                        >
                            {event.label}
                        </p>
                        {event.timestamp && (event.isCompleted || event.isCurrent) && (
                            <p className="text-sm text-gray-500">{formatDate(event.timestamp)}</p>
                        )}
                        {/* Tracking info if shipped */}
                        {event.status === "shipped" && event.isCurrent && order.tracking_number && (
                            <div className="mt-2 p-2 bg-gray-50 rounded text-sm">
                                <p className="text-gray-600">
                                    Tracking: <span className="font-mono">{order.tracking_number}</span>
                                </p>
                                {order.tracking_url && (
                                    <a
                                        href={order.tracking_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-blue-600 hover:underline"
                                    >
                                        Track Shipment →
                                    </a>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            ))}
        </div>
    );
}
