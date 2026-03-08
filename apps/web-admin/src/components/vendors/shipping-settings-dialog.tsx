"use client";

import * as React from "react";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";

interface ShippingSettingsDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  vendorId: string;
  initialShippingCharge: number;
  initialFreeShippingThreshold: number;
}

export function ShippingSettingsDialog({
  open,
  onClose,
  onSuccess,
  vendorId,
  initialShippingCharge,
  initialFreeShippingThreshold,
}: ShippingSettingsDialogProps) {
  const [shippingCharge, setShippingCharge] = React.useState(initialShippingCharge.toString());
  const [freeShippingThreshold, setFreeShippingThreshold] = React.useState(initialFreeShippingThreshold.toString());
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Sync state if props change (e.g. when opening)
  React.useEffect(() => {
    if (open) {
      setShippingCharge(initialShippingCharge.toString());
      setFreeShippingThreshold(initialFreeShippingThreshold.toString());
    }
  }, [open, initialShippingCharge, initialFreeShippingThreshold]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const supabase = createBrowserClient();
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      const { data: { session } } = await supabase.auth.getSession();
      if (userError || !user || !session?.access_token) {
        toast.error("Session expired. Please log in again.");
        return;
      }

      const response = await fetch(`/api/vendors/${vendorId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          shippingCharge: parseFloat(shippingCharge),
          freeShippingThreshold: parseFloat(freeShippingThreshold),
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update shipping settings");
      }

      toast.success("Shipping settings updated successfully");
      if (onSuccess) onSuccess();
      onClose();
    } catch (error: any) {
      toast.error(error.message || "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200" 
        onClick={onClose} 
      />

      {/* Dialog */}
      <div
        className="relative w-full max-w-md bg-white rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        style={{ background: "var(--admin-bg-card)" }}
      >
        <div className="p-6 border-b" style={{ borderColor: "var(--admin-border)" }}>
          <h2 className="text-xl font-bold" style={{ color: "var(--admin-text)" }}>
            Update Shipping Settings
          </h2>
          <p className="text-sm mt-1" style={{ color: "var(--admin-text-muted)" }}>
            Configure shipping rules for this vendor.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-2">
            <label 
              className="text-sm font-semibold uppercase tracking-wider" 
              style={{ color: "var(--admin-text-muted)" }}
            >
              Shipping Charge (₹)
            </label>
            <input
              type="number"
              value={shippingCharge}
              onChange={(e) => setShippingCharge(e.target.value)}
              onFocus={(e) => e.target.select()}
              placeholder="e.g. 99"
              className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-primary/20 outline-none transition-all"
              style={{ background: "var(--admin-bg)", borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
              required
              min="0"
            />
          </div>

          <div className="space-y-2">
            <label 
              className="text-sm font-semibold uppercase tracking-wider" 
              style={{ color: "var(--admin-text-muted)" }}
            >
              Free Shipping Threshold (₹)
            </label>
            <input
              type="number"
              value={freeShippingThreshold}
              onChange={(e) => setFreeShippingThreshold(e.target.value)}
              onFocus={(e) => e.target.select()}
              placeholder="e.g. 1999"
              className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-primary/20 outline-none transition-all"
              style={{ background: "var(--admin-bg)", borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
              required
              min="0"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-lg font-medium border transition-all hover:bg-black/5"
              style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 px-4 py-2.5 rounded-lg font-medium text-white transition-all hover:opacity-90 disabled:opacity-50"
              style={{ background: "var(--admin-secondary)" }}
            >
              {isSubmitting ? "Updating..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
