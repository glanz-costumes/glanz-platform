/**
 * Update Order Status Form Component
 * Form for updating order status, tracking info, and notes
 */

"use client";

import * as React from "react";
import type { OrderWithRelations, OrderStatus, OrderUpdateInput } from "@/domain/orders";
import { VALID_STATUS_TRANSITIONS, isValidStatusTransition } from "@/domain/orders";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface UpdateOrderStatusFormProps {
    order: OrderWithRelations;
    onUpdate: (updates: OrderUpdateInput) => Promise<void>;
    isLoading?: boolean;
}

// Status labels
const STATUS_LABELS: Record<OrderStatus, string> = {
    pending: "Pending",
    placed: "Placed",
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
    const [awbId, setAwbId] = React.useState(order.awb_id || "");
    const [courierPartner, setCourierPartner] = React.useState(order.courier_partner_name || "");
    const [courierNotes, setCourierNotes] = React.useState(order.courier_notes || "");
    const [weight, setWeight] = React.useState(order.weight?.toString() || "");
    const [deliveryStation, setDeliveryStation] = React.useState(order.delivery_station || "");
    const [sector, setSector] = React.useState(order.sector || "");
    const [sortZone, setSortZone] = React.useState(order.sort_zone || "");
    const [labelSize, setLabelSize] = React.useState(order.label_size || "LARGE");
    const [estimatedDelivery, setEstimatedDelivery] = React.useState(
        order.estimated_delivery_date?.split("T")[0] || ""
    );
    const [vendorNotes, setVendorNotes] = React.useState(order.vendor_notes || "");
    const [error, setError] = React.useState<string | null>(null);
    const [submitting, setSubmitting] = React.useState(false);
    const [showConfirmDialog, setShowConfirmDialog] = React.useState(false);
    const [pendingUpdates, setPendingUpdates] = React.useState<OrderUpdateInput | null>(null);

    // Sync form state when order prop changes (after update)
    React.useEffect(() => {
        setSelectedStatus(order.status);
        setTrackingNumber(order.tracking_number || "");
        setTrackingUrl(order.tracking_url || "");
        setAwbId(order.awb_id || "");
        setCourierPartner(order.courier_partner_name || "");
        setCourierNotes(order.courier_notes || "");
        setWeight(order.weight?.toString() || "");
        setDeliveryStation(order.delivery_station || "");
        setSector(order.sector || "");
        setSortZone(order.sort_zone || "");
        setLabelSize(order.label_size || "LARGE");
        setEstimatedDelivery(order.estimated_delivery_date?.split("T")[0] || "");
        setVendorNotes(order.vendor_notes || "");
        setError(null); // Clear any errors when order updates
    }, [order]);

    // Get valid next statuses - only show valid transitions
    const validNextStatuses = VALID_STATUS_TRANSITIONS[order.status] || [];
    const isTerminalState = validNextStatuses.length === 0;
    
    // Only show valid status transitions
    const availableStatuses = isTerminalState 
        ? [] // Terminal state - can't change
        : validNextStatuses.filter((status) => status !== order.status) as OrderStatus[];

    // Check if shipping fields should be shown
    const showShippingFields = selectedStatus === "shipped" || order.status === "shipped";

    // Prepare updates object
    const prepareUpdates = (): OrderUpdateInput => {
        const updates: OrderUpdateInput = {};

        // Only include changed values
        if (selectedStatus && selectedStatus !== order.status) {
            updates.status = selectedStatus;
        }
        if (trackingNumber !== (order.tracking_number || "")) {
            updates.tracking_number = trackingNumber || undefined;
        }
        if (trackingUrl !== (order.tracking_url || "")) {
            updates.tracking_url = trackingUrl || undefined;
        }
        if (awbId !== (order.awb_id || "")) {
            updates.awb_id = awbId || undefined;
        }
        if (courierPartner !== (order.courier_partner_name || "")) {
            updates.courier_partner_name = courierPartner || undefined;
        }
        if (courierNotes !== (order.courier_notes || "")) {
            updates.courier_notes = courierNotes || undefined;
        }
        if (weight !== (order.weight?.toString() || "")) {
            updates.weight = weight ? parseFloat(weight) : undefined;
        }
        if (deliveryStation !== (order.delivery_station || "")) {
            updates.delivery_station = deliveryStation || undefined;
        }
        if (sector !== (order.sector || "")) {
            updates.sector = sector || undefined;
        }
        if (sortZone !== (order.sort_zone || "")) {
            updates.sort_zone = sortZone || undefined;
        }
        if (labelSize !== (order.label_size || "LARGE")) {
            updates.label_size = labelSize || undefined;
        }
        if (estimatedDelivery !== (order.estimated_delivery_date?.split("T")[0] || "")) {
            updates.estimated_delivery_date = estimatedDelivery || undefined;
        }
        if (vendorNotes !== (order.vendor_notes || "")) {
            updates.vendor_notes = vendorNotes || undefined;
        }

        return updates;
    };

    // Handle form submission - show confirmation dialog
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        // Validate status transition
        if (selectedStatus && selectedStatus !== order.status) {
            if (!isValidStatusTransition(order.status, selectedStatus)) {
                const validStatuses = VALID_STATUS_TRANSITIONS[order.status] || [];
                const validStatusLabels = validStatuses.map(s => STATUS_LABELS[s as OrderStatus]).join(", ");
                setError(
                    `Invalid status transition. Cannot change from "${STATUS_LABELS[order.status]}" to "${STATUS_LABELS[selectedStatus]}". ` +
                    `Valid next statuses: ${validStatusLabels || "none"}. ` +
                    (order.status === "processing" && selectedStatus === "delivered" 
                        ? "Note: Order must be marked as 'Shipped' before it can be 'Delivered'."
                        : "")
                );
                return;
            }
        }

        // Validation for shipped status
        if (selectedStatus === "shipped") {
            if (!courierPartner.trim()) {
                setError("Courier Partner is required");
                return;
            }
            if (!awbId.trim()) {
                setError("AWB ID is required for the shipping label");
                return;
            }
            if (!trackingNumber.trim()) {
                setError("Tracking Number is required for customer notifications");
                return;
            }
            if (!weight.trim()) {
                setError("Weight is required for the shipping label");
                return;
            }
            if (!deliveryStation.trim()) {
                setError("Delivery Station is required for the shipping label");
                return;
            }
            if (!sector.trim()) {
                setError("Sector is required for the shipping label");
                return;
            }
            if (!sortZone.trim()) {
                setError("Sort Zone is required for the shipping label");
                return;
            }
        }

        const updates = prepareUpdates();

        // Check if there are any updates
        if (Object.keys(updates).length === 0) {
            setError("No changes to save");
            return;
        }

        // Store updates and show confirmation dialog
        setPendingUpdates(updates);
        setShowConfirmDialog(true);
    };

    // Handle confirmed update
    const handleConfirmUpdate = async () => {
        if (!pendingUpdates) return;

        setSubmitting(true);
        setShowConfirmDialog(false);
        try {
            await onUpdate(pendingUpdates);
            setPendingUpdates(null);
            // State will be synced via useEffect when order prop updates
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to update order");
            setPendingUpdates(null);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <>
            <form onSubmit={handleSubmit} className="space-y-4">
                {/* Current Status Display */}
                <div>
                    <Label className="mb-1" style={{ color: "var(--admin-text)" }}>Current Status</Label>
                    <div className="font-medium" style={{ color: "var(--admin-text)" }}>{STATUS_LABELS[order.status]}</div>
                </div>

                {/* Status Update - Hidden if Terminal */}
                {!isTerminalState ? (
                    <div>
                        <Label htmlFor="status" className="mb-1" style={{ color: "var(--admin-text)" }}>
                            Update Status
                        </Label>
                        <Select
                            value={selectedStatus || order.status}
                            onValueChange={(value) => setSelectedStatus(value as OrderStatus)}
                            disabled={isLoading || submitting}
                        >
                            <SelectTrigger id="status" style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)", color: "var(--admin-text)" }}>
                                <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value={order.status}>{STATUS_LABELS[order.status]} (Current)</SelectItem>
                                {availableStatuses.length > 0 ? (
                                    availableStatuses.map((status) => (
                                        <SelectItem key={status} value={status}>
                                            {STATUS_LABELS[status]}
                                        </SelectItem>
                                    ))
                                ) : (
                                    <SelectItem value={order.status} disabled>
                                        No valid transitions available
                                    </SelectItem>
                                )}
                            </SelectContent>
                        </Select>
                        {availableStatuses.length > 0 && (
                            <div className="mt-1 space-y-1">
                                <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                    Valid next statuses: {availableStatuses.map(s => STATUS_LABELS[s]).join(", ")}
                                </p>
                                {order.status === "processing" && (
                                    <p className="text-xs italic" style={{ color: "var(--admin-secondary)" }}>
                                        ⓘ Note: Order must be marked as "Shipped" before it can be "Delivered"
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="p-3 rounded-lg text-sm border" style={{ background: "var(--admin-bg)", borderColor: "var(--admin-border)", color: "var(--admin-text-muted)" }}>
                        <p className="font-medium mb-1">Terminal State</p>
                        This order is in a terminal state and its status cannot be changed further. You can still update internal notes below.
                    </div>
                )}

                {/* Shipping Fields */}
                {showShippingFields && (
                    <>
                        <div>
                            <Label htmlFor="courier_partner" className="mb-1" style={{ color: "var(--admin-text)" }}>
                                Courier Partner <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                type="text"
                                id="courier_partner"
                                value={courierPartner}
                                onChange={(e) => setCourierPartner(e.target.value)}
                                placeholder="e.g., BlueDart, FedEx, etc."
                                style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                                disabled={isLoading || submitting}
                            />
                        </div>

                        <div>
                            <Label htmlFor="awb_id" className="mb-1" style={{ color: "var(--admin-text)" }}>
                                AWB ID <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                type="text"
                                id="awb_id"
                                value={awbId}
                                onChange={(e) => setAwbId(e.target.value)}
                                placeholder="Enter AWB ID"
                                style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                                disabled={isLoading || submitting}
                            />
                        </div>

                        <div>
                            <Label htmlFor="tracking_number" className="mb-1" style={{ color: "var(--admin-text)" }}>
                                Tracking Number <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                type="text"
                                id="tracking_number"
                                value={trackingNumber}
                                onChange={(e) => setTrackingNumber(e.target.value)}
                                placeholder="Enter tracking number"
                                style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                                disabled={isLoading || submitting}
                            />
                        </div>

                        <div>
                            <Label htmlFor="tracking_url" className="mb-1" style={{ color: "var(--admin-text)" }}>
                                Tracking URL (Optional)
                            </Label>
                            <Input
                                type="url"
                                id="tracking_url"
                                value={trackingUrl}
                                onChange={(e) => setTrackingUrl(e.target.value)}
                                placeholder="https://..."
                                style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                                disabled={isLoading || submitting}
                            />
                        </div>

                        <div>
                            <Label htmlFor="courier_notes" className="mb-1" style={{ color: "var(--admin-text)" }}>
                                Courier Notes
                            </Label>
                            <Textarea
                                id="courier_notes"
                                value={courierNotes}
                                onChange={(e) => setCourierNotes(e.target.value)}
                                placeholder="Additional notes about shipping..."
                                rows={2}
                                style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                                disabled={isLoading || submitting}
                            />
                        </div>

                        <div>
                            <Label htmlFor="estimated_delivery" className="mb-1" style={{ color: "var(--admin-text)" }}>
                                Estimated Delivery Date
                            </Label>
                            <Input
                                type="date"
                                id="estimated_delivery"
                                value={estimatedDelivery}
                                onChange={(e) => setEstimatedDelivery(e.target.value)}
                                onClick={(e) => e.currentTarget.showPicker()}
                                min={new Date().toISOString().split("T")[0]}
                                style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                                disabled={isLoading || submitting}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4 pt-2 border-t" style={{ borderColor: "var(--admin-border)" }}>
                            <div className="col-span-2 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                                Logistics Information (For Label)
                            </div>
                            <div>
                                <Label htmlFor="weight" className="mb-1" style={{ color: "var(--admin-text)" }}>
                                    Weight (kg) <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    type="number"
                                    id="weight"
                                    step="0.001"
                                    value={weight}
                                    onChange={(e) => setWeight(e.target.value)}
                                    placeholder="0.260"
                                    style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                                    disabled={isLoading || submitting}
                                />
                            </div>
                            <div>
                                <Label htmlFor="label_size" className="mb-1" style={{ color: "var(--admin-text)" }}>
                                    Label Size
                                </Label>
                                <Select
                                    value={labelSize}
                                    onValueChange={setLabelSize}
                                    disabled={isLoading || submitting}
                                >
                                    <SelectTrigger id="label_size" style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)", color: "var(--admin-text)" }}>
                                        <SelectValue placeholder="Size" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="LARGE">LARGE</SelectItem>
                                        <SelectItem value="MEDIUM">MEDIUM</SelectItem>
                                        <SelectItem value="SMALL">SMALL</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <Label htmlFor="delivery_station" className="mb-1" style={{ color: "var(--admin-text)" }}>
                                    Delivery Station <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    type="text"
                                    id="delivery_station"
                                    value={deliveryStation}
                                    onChange={(e) => setDeliveryStation(e.target.value)}
                                    placeholder="e.g., MUMV"
                                    style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                                    disabled={isLoading || submitting}
                                />
                            </div>
                            <div>
                                <Label htmlFor="sector" className="mb-1" style={{ color: "var(--admin-text)" }}>
                                    Sector <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    type="text"
                                    id="sector"
                                    value={sector}
                                    onChange={(e) => setSector(e.target.value)}
                                    placeholder="e.g., S-20"
                                    style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                                    disabled={isLoading || submitting}
                                />
                            </div>
                            <div className="col-span-2">
                                <Label htmlFor="sort_zone" className="mb-1" style={{ color: "var(--admin-text)" }}>
                                    Sort Zone <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    type="text"
                                    id="sort_zone"
                                    value={sortZone}
                                    onChange={(e) => setSortZone(e.target.value)}
                                    placeholder="e.g., MUMV"
                                    style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                                    disabled={isLoading || submitting}
                                />
                            </div>
                        </div>
                    </>
                )}

                {/* Vendor Notes */}
                <div>
                    <Label htmlFor="vendor_notes" className="mb-1" style={{ color: "var(--admin-text)" }}>
                        Vendor Notes
                    </Label>
                    <Textarea
                        id="vendor_notes"
                        value={vendorNotes}
                        onChange={(e) => setVendorNotes(e.target.value)}
                        placeholder="Add internal notes about this order..."
                        rows={3}
                        style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                        disabled={isLoading || submitting}
                    />
                </div>

                {/* Error Message */}
                {error && (
                    <div className="p-3 rounded-lg text-sm" style={{ background: "var(--admin-error-light)", borderColor: "var(--admin-error)", borderWidth: "1px", color: "var(--admin-error)" }}>
                        {error}
                    </div>
                )}

                {/* Submit Button */}
                <Button
                    type="submit"
                    disabled={isLoading || submitting}
                    className="w-full"
                    style={{ background: "var(--admin-secondary)", color: "#fff" }}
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
                </Button>
            </form>

            {/* Confirmation Dialog */}
            <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
                <AlertDialogContent style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)" }}>
                    <AlertDialogHeader>
                        <AlertDialogTitle style={{ color: "var(--admin-text)" }}>Confirm Order Update</AlertDialogTitle>
                        <AlertDialogDescription style={{ color: "var(--admin-text-muted)" }}>
                            {pendingUpdates?.status && pendingUpdates.status !== order.status ? (
                                <>
                                    Are you sure you want to update this order status from <strong>{STATUS_LABELS[order.status]}</strong> to <strong>{STATUS_LABELS[pendingUpdates.status]}</strong>?
                                    {pendingUpdates.status === "shipped" && " This will notify the customer and require tracking information."}
                                    {pendingUpdates.status === "delivered" && " This will mark the order as completed. Make sure the order has been shipped first."}
                                    {pendingUpdates.status === "cancelled" && " This action cannot be undone."}
                                    {pendingUpdates.status === "returned" && " This indicates the customer has returned the order."}
                                    {pendingUpdates.status === "refunded" && " This will process a refund for the order."}
                                </>
                            ) : (
                                "Are you sure you want to update this order? The changes will be saved immediately."
                            )}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel
                            onClick={() => {
                                setShowConfirmDialog(false);
                                setPendingUpdates(null);
                            }}
                            style={{ background: "var(--admin-bg)", borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                        >
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleConfirmUpdate}
                            style={{ background: "var(--admin-secondary)", color: "#fff" }}
                        >
                            Confirm Update
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
