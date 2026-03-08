/**
 * Order Detail Hook
 * Business logic for fetching and managing order detail data
 */

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";
import type { Order, Payment } from "../types";

interface UseOrderDetailOptions {
  orderId: string;
}

interface UseOrderDetailReturn {
  order: Order | null;
  loading: boolean;
  error: string | null;
  updating: boolean;
  verifyingPayment: string | null;
  markingPaymentPaid: string | null;
  refetch: () => Promise<void>;
  updateStatus: (data: {
    status: string;
    adminNotes?: string;
    courierPartnerName?: string;
    awbId?: string;
    courierNotes?: string;
    trackingNumber?: string;
    trackingUrl?: string;
    weight?: number;
    deliveryStation?: string;
    sector?: string;
    sortZone?: string;
    labelSize?: string;
  }) => Promise<void>;
  updateSettlement: (data: {
    settlementStatus: string;
    settlementAmount?: string;
    settlementTransactionType?: string;
    settlementReference?: string;
    settlementNotes?: string;
  }) => Promise<void>;
  verifyPayment: (payment: Payment) => Promise<void>;
  markPaymentPaid: (payment: Payment) => Promise<void>;
}

/**
 * Get authentication token
 */
async function getAuthToken(): Promise<string | null> {
  const supabase = createBrowserClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  const { data: { session } } = await supabase.auth.getSession();
  if (userError || !user || !session?.access_token) return null;
  return session.access_token;
}

/**
 * Fetch order detail from API
 */
async function fetchOrderDetail(orderId: string, token: string): Promise<Order> {
  const response = await fetch(`/api/orders/${orderId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to fetch order");
  }

  const data = await response.json();
  return data.order;
}

/**
 * Custom hook for order detail page
 */
export function useOrderDetail({ orderId }: UseOrderDetailOptions): UseOrderDetailReturn {
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [verifyingPayment, setVerifyingPayment] = useState<string | null>(null);
  const [markingPaymentPaid, setMarkingPaymentPaid] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        setError("Session expired. Please login again.");
        setLoading(false);
        return;
      }

      const orderData = await fetchOrderDetail(orderId, token);
      setOrder(orderData);
    } catch (err: any) {
      const errorMessage = err.message || "Failed to load order";
      console.error("Error fetching order:", err);
      setError(errorMessage);
      toast.error("Failed to load order", { description: errorMessage });

      if (errorMessage.includes("not found")) {
        router.push("/dashboard/orders");
      }
    } finally {
      setLoading(false);
    }
  }, [orderId, router]);

  useEffect(() => {
    if (orderId) {
      fetchData();
    }
  }, [orderId, fetchData]);

  // Real-time synchronization
  useEffect(() => {
    if (!orderId) return;

    const supabase = createBrowserClient();
    
    // Listen to changes in the orders table for this specific order
    const orderChannel = supabase
      .channel(`order-changes-${orderId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
          filter: `id=eq.${orderId}`
        },
        () => {
          console.log('[Realtime] Order changed, refetching...');
          fetchData();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'payments',
          filter: `order_id=eq.${orderId}`
        },
        () => {
          console.log('[Realtime] Payment changed, refetching...');
          fetchData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(orderChannel);
    };
  }, [orderId, fetchData]);

  const updateStatus = useCallback(async (data: {
    status: string;
    adminNotes?: string;
    courierPartnerName?: string;
    awbId?: string;
    courierNotes?: string;
    trackingNumber?: string;
    trackingUrl?: string;
    weight?: number;
    deliveryStation?: string;
    sector?: string;
    sortZone?: string;
    labelSize?: string;
  }) => {
    if (!order) return;

    try {
      setUpdating(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      const updatePayload: any = {
        status: data.status,
        admin_notes: data.adminNotes || undefined,
      };

      // Include courier fields if status is shipped
      if (data.status === "shipped") {
        if (data.courierPartnerName) updatePayload.courier_partner_name = data.courierPartnerName;
        if (data.awbId) updatePayload.awb_id = data.awbId;
        if (data.trackingNumber) updatePayload.tracking_number = data.trackingNumber;
        if (data.courierNotes) updatePayload.courier_notes = data.courierNotes;
        if (data.weight !== undefined) updatePayload.weight = data.weight;
        if (data.deliveryStation) updatePayload.delivery_station = data.deliveryStation;
        if (data.sector) updatePayload.sector = data.sector;
        if (data.sortZone) updatePayload.sort_zone = data.sortZone;
        if (data.labelSize) updatePayload.label_size = data.labelSize;
      }

      const response = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updatePayload),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to update order");
      }

      toast.success("Order updated successfully");
      
      await fetchData(); // Refresh order data
      
      // Notify orders list page to refetch
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("order-status-updated", { 
          detail: { orderId } 
        }));
      }
    } catch (err: any) {
      toast.error("Failed to update order", { description: err.message });
      throw err;
    } finally {
      setUpdating(false);
    }
  }, [order, orderId, fetchData]);

  const updateSettlement = useCallback(async (data: {
    settlementStatus: string;
    settlementAmount?: string;
    settlementTransactionType?: string;
    settlementReference?: string;
    settlementNotes?: string;
  }) => {
    if (!order) return;

    try {
      setUpdating(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      // Settlement: admin pays vendor (vendor payable only; all admin orders are online)
      const expectedAmount = order.vendor_payable || 0;

      if (data.settlementAmount) {
        const amount = parseFloat(data.settlementAmount);
        if (isNaN(amount) || amount <= 0) {
          toast.error("Invalid amount", { description: "Please enter a valid positive number" });
          return;
        }
        const tolerance = expectedAmount * 0.01;
        if (amount < (expectedAmount - tolerance) || amount > (expectedAmount + tolerance)) {
          const expectedDisplay = new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0,
          }).format(expectedAmount);
          toast.error("Invalid settlement amount", {
            description: `Expected vendor payable: ${expectedDisplay}. Admin pays this amount to vendor.`,
          });
          return;
        }
      }

      const updatePayload: any = {
        settlement_status: data.settlementStatus,
        payout_reference: data.settlementReference || null,
      };

      // Add settlement details if provided
      if (data.settlementAmount) {
        updatePayload.settlement_amount = parseFloat(data.settlementAmount);
      }
      if (data.settlementTransactionType) {
        updatePayload.settlement_transaction_type = data.settlementTransactionType;
      }
      if (data.settlementNotes) {
        updatePayload.settlement_notes = data.settlementNotes;
      }

      const response = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updatePayload),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update settlement");
      }

      toast.success("Settlement updated successfully");
      await fetchData(); // Refresh order data
      
      // Notify orders list page to refetch
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("order-status-updated", { 
          detail: { orderId } 
        }));
      }
    } catch (err: any) {
      toast.error("Failed to update settlement", { description: err.message });
      throw err;
    } finally {
      setUpdating(false);
    }
  }, [order, orderId, fetchData]);

  const verifyPayment = useCallback(async (payment: Payment) => {
    if (!payment.gateway_payment_id || payment.gateway !== "razorpay") {
      toast.error("Invalid payment", { description: "This payment cannot be verified" });
      return;
    }

    try {
      setVerifyingPayment(payment.id);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      const response = await fetch(`/api/payments/razorpay/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          payment_id: payment.gateway_payment_id,
          order_id: orderId,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to verify payment");
      }

      const data = await response.json();
      
      if (data.status === "captured") {
        toast.success("Payment verified successfully", { 
          description: `Payment of ₹${(data.amount / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })} has been captured` 
        });
      } else if (data.status === "authorized") {
        toast.info("Payment authorized but not captured", { 
          description: "Payment is authorized but may need manual capture" 
        });
      } else if (data.status === "failed") {
        toast.error("Payment verification failed", { 
          description: "This payment has failed according to Razorpay" 
        });
      } else {
        toast.info("Payment status checked", { 
          description: `Current status: ${data.status}` 
        });
      }

      // Refresh order to get updated payment status
      await fetchData();
    } catch (err: any) {
      toast.error("Failed to verify payment", { description: err.message });
    } finally {
      setVerifyingPayment(null);
    }
  }, [orderId, fetchData]);

  const markPaymentPaid = useCallback(async (payment: Payment) => {
    if (payment.gateway !== "razorpay") {
      toast.error("Only Razorpay payments can be marked as paid here");
      return;
    }
    if (payment.status === "completed") {
      toast.info("Payment is already completed");
      return;
    }
    try {
      setMarkingPaymentPaid(payment.id);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }
      const response = await fetch(`/api/payments/${payment.id}/mark-paid`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Failed to mark payment as paid");
      }
      toast.success("Payment marked as paid", {
        description: "Order payment and status have been updated.",
      });
      await fetchData();
    } catch (err: unknown) {
      toast.error("Failed to mark as paid", {
        description: err instanceof Error ? err.message : "Unknown error",
      });
    } finally {
      setMarkingPaymentPaid(null);
    }
  }, [fetchData]);

  return {
    order,
    loading,
    error,
    updating,
    verifyingPayment,
    markingPaymentPaid,
    refetch: fetchData,
    updateStatus,
    updateSettlement,
    verifyPayment,
    markPaymentPaid,
  };
}
