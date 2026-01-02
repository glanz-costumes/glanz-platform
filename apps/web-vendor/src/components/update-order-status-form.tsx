/**
 * Update Order Status Form Component
 * Form for updating order status, tracking info, and notes
 */

"use client";

import * as React from "react";
import type { OrderWithRelations, OrderStatus, OrderUpdateInput } from "@/stores/use-orders-store";

interface UpdateOrderStatusFormProps {
    order: OrderWithRelations;
    onUpdate: (updates: OrderUpdateInput) => Promise<void>;
    isLoading?: boolean;
}

// Valid status transitions
const VALID_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
    pending: ["confirmed", "cancelled"],
    confirmed: ["processing", "cancelled"],
    processing: ["shipped", "cancelled"],
    shipped: ["delivered", "returned"],
    delivered: ["returned"],
    cancelled: [],
    returned: ["refunded"],
    refunded: [],
};

// Status labels
const STATUS_LABELS: Record<OrderStatus, string> = {
    pending: "Pending",
    confirmed: "Confirmed",
    processing: "Processing",
    shipped: "Shipped",
    delivered: "Delivered",
    cancelled: "Cancelled",
    returned: "Returned",
    refunded: "Refunded",
};

export function UpdateOrderStatusForm({ order, onUpdate, isLoading = false }: UpdateOrderStatusFormProps) {
    const [selectedStatus, setSelectedStatus] = React.useState<OrderStatus | "">(order.status);
    const [trackingNumber, setTrackingNumber] = React.useState(order.tracking_number || "");
    const [trackingUrl, setTrackingUrl] = React.useState(order.tracking_url || "");
    const [estimatedDelivery, setEstimatedDelivery] = React.useState(
        order.estimated_delivery_date?.split("T")[0] || ""
    );
    const [vendorNotes, setVendorNotes] = React.useState(order.vendor_notes || "");
    const [error, setError] = React.useState<string | null>(null);
    const [submitting, setSubmitting] = React.useState(false);

    // Get valid next statuses
    const validNextStatuses = VALID_STATUS_TRANSITIONS[order.status] || [];
    const isTerminalState = validNextStatuses.length === 0;

    // Check if shipping fields should be shown
    const showShippingFields = selectedStatus === "shipped" || order.status === "shipped";

    // Handle form submission
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        // Validation
        if (selectedStatus === "shipped" && !trackingNumber.trim()) {
            setError("Tracking number is required when marking as shipped");
            return;
        }

        const updates: OrderUpdateInput = {};

        // Only include changed values
        if (selectedStatus && selectedStatus !== order.status) {
            updates.status = selectedStatus;
        }
        if (trackingNumber !== (order.tracking_number || "")) {
            updates.tracking_number = trackingNumber;
        }
        if (trackingUrl !== (order.tracking_url || "")) {
            updates.tracking_url = trackingUrl;
        }
        if (estimatedDelivery !== (order.estimated_delivery_date?.split("T")[0] || "")) {
            updates.estimated_delivery_date = estimatedDelivery || undefined;
        }
        if (vendorNotes !== (order.vendor_notes || "")) {
            updates.vendor_notes = vendorNotes;
        }

        // Check if there are any updates
        if (Object.keys(updates).length === 0) {
            setError("No changes to save");
            return;
        }

        setSubmitting(true);
        try {
            await onUpdate(updates);
        } catch {
            setError("Failed to update order");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            {/* Current Status Display */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Current Status</label>
                <div className="text-gray-900 font-medium">{STATUS_LABELS[order.status]}</div>
            </div>

            {/* Status Update */}
            {!isTerminalState && (
                <div>
                    <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-1">
                        Update Status
                    </label>
                    <select
                        id="status"
                        value={selectedStatus}
                        onChange={(e) => setSelectedStatus(e.target.value as OrderStatus)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        disabled={isLoading || submitting}
                    >
                        <option value={order.status}>{STATUS_LABELS[order.status]} (Current)</option>
                        {validNextStatuses.map((status) => (
                            <option key={status} value={status}>
                                {STATUS_LABELS[status]}
                            </option>
                        ))}
                    </select>
                </div>
            )}

            {isTerminalState && (
                <div className="p-3 bg-gray-50 rounded-lg text-sm text-gray-600">
                    This order is in a terminal state and cannot be updated further.
                </div>
            )}

            {/* Shipping Fields */}
            {showShippingFields && (
                <>
                    <div>
                        <label htmlFor="tracking_number" className="block text-sm font-medium text-gray-700 mb-1">
                            Tracking Number {selectedStatus === "shipped" && <span className="text-red-500">*</span>}
                        </label>
                        <input
                            type="text"
                            id="tracking_number"
                            value={trackingNumber}
                            onChange={(e) => setTrackingNumber(e.target.value)}
                            placeholder="Enter tracking number"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            disabled={isLoading || submitting}
                        />
                    </div>

                    <div>
                        <label htmlFor="tracking_url" className="block text-sm font-medium text-gray-700 mb-1">
                            Tracking URL
                        </label>
                        <input
                            type="url"
                            id="tracking_url"
                            value={trackingUrl}
                            onChange={(e) => setTrackingUrl(e.target.value)}
                            placeholder="https://..."
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            disabled={isLoading || submitting}
                        />
                    </div>

                    <div>
                        <label htmlFor="estimated_delivery" className="block text-sm font-medium text-gray-700 mb-1">
                            Estimated Delivery Date
                        </label>
                        <input
                            type="date"
                            id="estimated_delivery"
                            value={estimatedDelivery}
                            onChange={(e) => setEstimatedDelivery(e.target.value)}
                            min={new Date().toISOString().split("T")[0]}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            disabled={isLoading || submitting}
                        />
                    </div>
                </>
            )}

            {/* Vendor Notes */}
            <div>
                <label htmlFor="vendor_notes" className="block text-sm font-medium text-gray-700 mb-1">
                    Vendor Notes
                </label>
                <textarea
                    id="vendor_notes"
                    value={vendorNotes}
                    onChange={(e) => setVendorNotes(e.target.value)}
                    placeholder="Add internal notes about this order..."
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                    disabled={isLoading || submitting}
                />
            </div>

            {/* Error Message */}
            {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                    {error}
                </div>
            )}

            {/* Submit Button */}
            {!isTerminalState && (
                <button
                    type="submit"
                    disabled={isLoading || submitting}
                    className="w-full px-4 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    {submitting ? (
                        <span className="flex items-center justify-center gap-2">
                            <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                                <circle
                                    className="opacity-25"
                                    cx="12"
                                    cy="12"
                                    r="10"
                                    stroke="currentColor"
                                    strokeWidth="4"
                                />
                                <path
                                    className="opacity-75"
                                    fill="currentColor"
                                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                />
                            </svg>
                            Updating...
                        </span>
                    ) : (
                        "Update Order"
                    )}
                </button>
            )}
        </form>
    );
}
