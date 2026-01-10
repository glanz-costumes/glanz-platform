/**
 * Order Detail Page
 * View complete order information, commission breakdown, and manage order status
 */

"use client";

import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";
import { calculateCommission } from "@/lib/commission-calculator";

interface OrderItem {
  id: string;
  product_name: string;
  variant_name: string | null;
  product_image_url: string | null;
  unit_price: number;
  quantity: number;
  total_price: number;
  is_returned: boolean;
}

interface Payment {
  id: string;
  amount: number;
  status: string;
  gateway: string;
  gateway_payment_id?: string | null;
  gateway_order_id?: string | null;
  gateway_signature?: string | null;
  transaction_id: string | null;
  receipt_url: string | null;
  paid_at: string | null;
  created_at: string;
}

interface Order {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  subtotal: number;
  tax_amount: number;
  shipping_amount: number;
  discount_amount: number;
  commission_amount: number;
  commission_rate: number | null;
  vendor_payable: number;
  plan_at_order_time: string | null;
  payment_method_at_order_time: string | null;
  settlement_status: string | null;
  settlement_id: string | null;
  payout_reference: string | null;
  shipping_address: any;
  customer_notes: string | null;
  vendor_notes: string | null;
  admin_notes: string | null;
  created_at: string;
  shipped_at: string | null;
  delivered_at: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  vendor: {
    id: string;
    store_name: string;
    business_name: string;
    email: string;
    phone: string;
    subscription_plan: string;
    subscription_status: string | null;
  };
  customer: {
    id: string;
    full_name: string;
    email: string;
    phone: string;
  };
  settlement: {
    id: string;
    settlement_period_start?: string | null;
    settlement_period_end?: string | null;
    settlement_status: string;
    net_settlement_amount: number;
  } | null;
  items: OrderItem[];
  payments: Payment[];
}

// Status badge component
function StatusBadge({ status }: { status: string }) {
  const statusColors: Record<string, { bg: string; color: string }> = {
    pending: { bg: "var(--admin-warning-light)", color: "var(--admin-warning-dark)" },
    confirmed: { bg: "var(--admin-info-light)", color: "var(--admin-info-dark)" },
    processing: { bg: "var(--admin-info-light)", color: "var(--admin-info-dark)" },
    shipped: { bg: "var(--admin-success-light)", color: "var(--admin-success-dark)" },
    delivered: { bg: "var(--admin-success-light)", color: "var(--admin-success-dark)" },
    cancelled: { bg: "var(--admin-error-light)", color: "var(--admin-error-dark)" },
    returned: { bg: "var(--admin-error-light)", color: "var(--admin-error-dark)" },
    refunded: { bg: "var(--admin-error-light)", color: "var(--admin-error-dark)" },
  };

  const colors = statusColors[status] || { bg: "var(--admin-bg)", color: "var(--admin-text)" };
  const displayName = status.charAt(0).toUpperCase() + status.slice(1);

  return (
    <span
      className="px-3 py-1 rounded-full text-sm font-medium"
      style={{ background: colors.bg, color: colors.color }}
    >
      {displayName}
    </span>
  );
}

export default function OrderDetailPage() {
  const router = useRouter();
  const params = useParams();
  const orderId = params.id as string;

  const [order, setOrder] = React.useState<Order | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [updating, setUpdating] = React.useState(false);
  const [showStatusModal, setShowStatusModal] = React.useState(false);
  const [showSettlementModal, setShowSettlementModal] = React.useState(false);
  const [newStatus, setNewStatus] = React.useState("");
  const [adminNotes, setAdminNotes] = React.useState("");
  const [verifyingPayment, setVerifyingPayment] = React.useState<string | null>(null);
  
  // Settlement form state
  const [settlementStatus, setSettlementStatus] = React.useState("");
  const [settlementAmount, setSettlementAmount] = React.useState("");
  const [settlementTransactionType, setSettlementTransactionType] = React.useState("");
  const [settlementReference, setSettlementReference] = React.useState("");
  const [settlementNotes, setSettlementNotes] = React.useState("");

  React.useEffect(() => {
    fetchOrder();
  }, [orderId]);

  const getAuthToken = async () => {
    const supabase = createBrowserClient();
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token;
  };

  const fetchOrder = async () => {
    try {
      setLoading(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      const response = await fetch(`/api/orders/${orderId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch order");
      }

      const data = await response.json();
      setOrder(data.order);
      setAdminNotes(data.order.admin_notes || "");
      
      // Initialize settlement form with current values
      if (data.order) {
        setSettlementStatus(data.order.settlement_status || "pending");
        setSettlementReference(data.order.payout_reference || "");
      }
    } catch (err: any) {
      toast.error("Failed to load order", { description: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!newStatus || !order) return;

    try {
      setUpdating(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      const response = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: newStatus,
          admin_notes: adminNotes,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update order");
      }

      toast.success("Order updated successfully");
      setShowStatusModal(false);
      setNewStatus("");
      fetchOrder(); // Refresh order data
    } catch (err: any) {
      toast.error("Failed to update order", { description: err.message });
    } finally {
      setUpdating(false);
    }
  };

  const handleSettlementUpdate = async () => {
    if (!order) return;

    try {
      setUpdating(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      // Validate settlement amount based on payment method
      const isCOD = order.payment_method_at_order_time === "cod" || 
                    order.payment_method_at_order_time === "cash_on_delivery";
      const expectedAmount = isCOD 
        ? (order.commission_amount || 0)  // COD: Vendor owes commission
        : (order.vendor_payable || 0);     // Online: Admin owes vendor

      if (settlementAmount) {
        const amount = parseFloat(settlementAmount);
        if (isNaN(amount) || amount <= 0) {
          toast.error("Invalid amount", { description: "Please enter a valid positive number" });
          return;
        }
        
        // Allow 1% tolerance for rounding
        const tolerance = expectedAmount * 0.01;
        if (amount < (expectedAmount - tolerance) || amount > (expectedAmount + tolerance)) {
          const expectedDisplay = formatCurrency(expectedAmount);
          const direction = isCOD 
            ? `Vendor should pay commission of ${expectedDisplay} to admin`
            : `Admin should pay ${expectedDisplay} to vendor`;
          toast.error("Invalid settlement amount", { 
            description: `Expected: ${expectedDisplay}. ${direction}` 
          });
          return;
        }
      }

      const updatePayload: any = {
        settlement_status: settlementStatus,
        payout_reference: settlementReference || null,
      };

      // Add settlement details if provided
      if (settlementAmount) {
        updatePayload.settlement_amount = parseFloat(settlementAmount);
      }
      if (settlementTransactionType) {
        updatePayload.settlement_transaction_type = settlementTransactionType;
      }
      if (settlementNotes) {
        updatePayload.settlement_notes = settlementNotes;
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
      setShowSettlementModal(false);
      fetchOrder(); // Refresh order data
    } catch (err: any) {
      toast.error("Failed to update settlement", { description: err.message });
    } finally {
      setUpdating(false);
    }
  };

  const handleVerifyPayment = async (payment: Payment) => {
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
      fetchOrder();
    } catch (err: any) {
      toast.error("Failed to verify payment", { description: err.message });
    } finally {
      setVerifyingPayment(null);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getPaymentMethodDisplay = (method: string | null) => {
    if (!method) return "N/A";
    if (method === "razorpay") return "Razorpay";
    if (method === "cash_on_delivery" || method === "cod") return "Cash on Delivery";
    return method.charAt(0).toUpperCase() + method.slice(1);
  };

  const getSubscriptionPlanDisplay = (plan: string | null) => {
    if (!plan) return "N/A";
    const planMap: Record<string, string> = {
      free: "Free",
      base: "Base",
      growth: "Growth",
      basic: "Basic (Legacy)",
      pro: "Pro (Legacy)",
      enterprise: "Enterprise (Legacy)",
    };
    return planMap[plan.toLowerCase()] || plan;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div
            className="w-8 h-8 border-4 rounded-full animate-spin mx-auto"
            style={{ borderColor: "var(--admin-border)", borderTopColor: "var(--admin-secondary)" }}
          />
          <p className="mt-2 text-sm" style={{ color: "var(--admin-text-muted)" }}>
            Loading order...
          </p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="text-center py-12">
        <p style={{ color: "var(--admin-error)" }}>Order not found</p>
        <Link href="/dashboard/orders" className="text-sm mt-2 inline-block" style={{ color: "var(--admin-secondary)" }}>
          Back to Orders
        </Link>
      </div>
    );
  }

  // Calculate commission breakdown (if not already calculated)
  const commissionCalc = order.commission_rate
    ? {
        rate: order.commission_rate,
        amount: order.commission_amount,
        vendorPayable: order.vendor_payable,
      }
    : calculateCommission(
        order.total_amount,
        order.plan_at_order_time,
        order.payment_method_at_order_time
      );
  
  // Normalize to consistent structure
  const commissionBreakdown = 'rate' in commissionCalc
    ? commissionCalc
    : {
        rate: commissionCalc.commissionRate,
        amount: commissionCalc.commissionAmount,
        vendorPayable: commissionCalc.vendorPayable,
      };

  return (
    <div>
      {/* Breadcrumb */}
      <div className="mb-6">
        <Link
          href="/dashboard/orders"
          className="text-sm flex items-center gap-1"
          style={{ color: "var(--admin-secondary)" }}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Orders
        </Link>
      </div>

      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
            Order #{order.order_number}
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--admin-text-muted)" }}>
            Placed on {formatDate(order.created_at)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={order.status} />
          <button
            onClick={() => {
              setNewStatus(order.status);
              setShowStatusModal(true);
            }}
            className="px-4 py-2 rounded-lg font-medium text-sm"
            style={{
              background: "var(--admin-secondary)",
              color: "#fff",
            }}
          >
            Update Status
          </button>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Order Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order Items */}
          <div
            className="rounded-xl p-6"
            style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}
          >
            <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
              Order Items ({order.items.length})
            </h2>
            <div className="space-y-4">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start gap-4 p-4 rounded-lg"
                  style={{ background: "var(--admin-bg)", border: "1px solid var(--admin-border)" }}
                >
                  {item.product_image_url && (
                    <img
                      src={item.product_image_url}
                      alt={item.product_name}
                      className="w-16 h-16 object-cover rounded"
                    />
                  )}
                  <div className="flex-1">
                    <p className="font-medium" style={{ color: "var(--admin-text)" }}>
                      {item.product_name}
                    </p>
                    {item.variant_name && (
                      <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                        Variant: {item.variant_name}
                      </p>
                    )}
                    <p className="text-sm mt-1" style={{ color: "var(--admin-text-muted)" }}>
                      {item.quantity} × {formatCurrency(item.unit_price)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium" style={{ color: "var(--admin-text)" }}>
                      {formatCurrency(item.total_price)}
                    </p>
                    {item.is_returned && (
                      <span className="text-xs px-2 py-0.5 rounded" style={{ background: "var(--admin-error-light)", color: "var(--admin-error-dark)" }}>
                        Returned
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Payment Information */}
          {order.payments.length > 0 && (
            <div
              className="rounded-xl p-6"
              style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}
            >
              <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
                Payment Information
              </h2>
              <div className="space-y-3">
                {order.payments.map((payment) => (
                  <div
                    key={payment.id}
                    className="p-4 rounded-lg"
                    style={{ background: "var(--admin-bg)", border: "1px solid var(--admin-border)" }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <p className="font-medium" style={{ color: "var(--admin-text)" }}>
                          {payment.gateway === "razorpay" ? "Razorpay" : payment.gateway === "cash_on_delivery" ? "Cash on Delivery" : payment.gateway}
                        </p>
                        <StatusBadge status={payment.status} />
                      </div>
                      <p className="text-lg font-semibold" style={{ color: "var(--admin-text)" }}>
                        {formatCurrency(payment.amount)}
                      </p>
                    </div>
                    {payment.gateway === "razorpay" && payment.gateway_payment_id && (
                      <div className="mt-3 flex gap-2">
                        <button
                          onClick={() => handleVerifyPayment(payment)}
                          disabled={verifyingPayment === payment.id}
                          className="px-4 py-2 rounded-lg text-sm font-medium text-white transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                          style={{ background: "var(--admin-secondary)", boxShadow: "var(--admin-shadow-sm)" }}
                        >
                          {verifyingPayment === payment.id ? (
                            <span className="flex items-center gap-2">
                              <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                              Verifying...
                            </span>
                          ) : (
                            "Verify with Razorpay"
                          )}
                        </button>
                      </div>
                    )}
                    {payment.gateway_payment_id && (
                      <p className="text-sm mt-2" style={{ color: "var(--admin-text-muted)" }}>
                        Payment ID: <span className="font-mono">{payment.gateway_payment_id}</span>
                      </p>
                    )}
                    {payment.transaction_id && (
                      <p className="text-sm mt-1" style={{ color: "var(--admin-text-muted)" }}>
                        Transaction ID: <span className="font-mono">{payment.transaction_id}</span>
                      </p>
                    )}
                    {payment.paid_at && (
                      <p className="text-sm mt-1" style={{ color: "var(--admin-text-muted)" }}>
                        Paid on: {formatDate(payment.paid_at)}
                      </p>
                    )}
                    {payment.receipt_url && (
                      <a
                        href={payment.receipt_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm mt-2 inline-block"
                        style={{ color: "var(--admin-secondary)" }}
                      >
                        View Receipt →
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Shipping Address */}
          {order.shipping_address && (
            <div
              className="rounded-xl p-6"
              style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}
            >
              <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
                Shipping Address
              </h2>
              <div className="p-4 rounded-lg" style={{ background: "var(--admin-bg)", border: "1px solid var(--admin-border)" }}>
                {typeof order.shipping_address === "string" ? (
                  <pre className="text-sm whitespace-pre-wrap" style={{ color: "var(--admin-text)" }}>
                    {order.shipping_address}
                  </pre>
                ) : (
                  <div className="text-sm space-y-1" style={{ color: "var(--admin-text)" }}>
                    <p className="font-medium">{order.shipping_address.full_name || ""}</p>
                    <p>{order.shipping_address.address_line1 || ""}</p>
                    {order.shipping_address.address_line2 && <p>{order.shipping_address.address_line2}</p>}
                    <p>
                      {order.shipping_address.city || ""}, {order.shipping_address.state || ""} {order.shipping_address.pincode || ""}
                    </p>
                    <p>{order.shipping_address.country || "India"}</p>
                    {order.shipping_address.phone && <p className="mt-2">Phone: {order.shipping_address.phone}</p>}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tracking Information */}
          {(order.tracking_number || order.shipped_at) && (
            <div
              className="rounded-xl p-6"
              style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}
            >
              <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
                Tracking Information
              </h2>
              <div className="space-y-2 text-sm" style={{ color: "var(--admin-text)" }}>
                {order.tracking_number && (
                  <p>
                    <span className="font-medium">Tracking Number:</span> {order.tracking_number}
                  </p>
                )}
                {order.tracking_url && (
                  <p>
                    <a
                      href={order.tracking_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      Track Package →
                    </a>
                  </p>
                )}
                {order.shipped_at && (
                  <p>
                    <span className="font-medium">Shipped on:</span> {formatDate(order.shipped_at)}
                  </p>
                )}
                {order.delivered_at && (
                  <p>
                    <span className="font-medium">Delivered on:</span> {formatDate(order.delivered_at)}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Notes */}
          {(order.customer_notes || order.vendor_notes || order.admin_notes) && (
            <div
              className="rounded-xl p-6"
              style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}
            >
              <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
                Notes
              </h2>
              <div className="space-y-3">
                {order.customer_notes && (
                  <div>
                    <p className="text-sm font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>
                      Customer Notes:
                    </p>
                    <p className="text-sm p-3 rounded-lg" style={{ background: "var(--admin-bg)", color: "var(--admin-text)" }}>
                      {order.customer_notes}
                    </p>
                  </div>
                )}
                {order.vendor_notes && (
                  <div>
                    <p className="text-sm font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>
                      Vendor Notes:
                    </p>
                    <p className="text-sm p-3 rounded-lg" style={{ background: "var(--admin-bg)", color: "var(--admin-text)" }}>
                      {order.vendor_notes}
                    </p>
                  </div>
                )}
                {order.admin_notes && (
                  <div>
                    <p className="text-sm font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>
                      Admin Notes:
                    </p>
                    <p className="text-sm p-3 rounded-lg" style={{ background: "var(--admin-bg)", color: "var(--admin-text)" }}>
                      {order.admin_notes}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Column - Summary */}
        <div className="space-y-6">
          {/* Order Summary */}
          <div
            className="rounded-xl p-6"
            style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}
          >
            <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
              Order Summary
            </h2>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span style={{ color: "var(--admin-text-muted)" }}>Subtotal:</span>
                <span style={{ color: "var(--admin-text)" }}>{formatCurrency(order.subtotal)}</span>
              </div>
              {order.tax_amount > 0 && (
                <div className="flex justify-between text-sm">
                  <span style={{ color: "var(--admin-text-muted)" }}>Tax:</span>
                  <span style={{ color: "var(--admin-text)" }}>{formatCurrency(order.tax_amount)}</span>
                </div>
              )}
              {order.shipping_amount > 0 && (
                <div className="flex justify-between text-sm">
                  <span style={{ color: "var(--admin-text-muted)" }}>Shipping:</span>
                  <span style={{ color: "var(--admin-text)" }}>{formatCurrency(order.shipping_amount)}</span>
                </div>
              )}
              {order.discount_amount > 0 && (
                <div className="flex justify-between text-sm text-green-600">
                  <span>Discount:</span>
                  <span>-{formatCurrency(order.discount_amount)}</span>
                </div>
              )}
              <div className="border-t pt-3 mt-3" style={{ borderColor: "var(--admin-border)" }}>
                <div className="flex justify-between font-semibold">
                  <span style={{ color: "var(--admin-text)" }}>Total:</span>
                  <span className="text-lg" style={{ color: "var(--admin-text)" }}>
                    {formatCurrency(order.total_amount)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Commission Breakdown */}
          <div
            className="rounded-xl p-6"
            style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}
          >
            <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
              Commission Breakdown
            </h2>
            <div className="space-y-3">
              <div className="p-3 rounded-lg" style={{ background: "var(--admin-bg)", border: "1px solid var(--admin-border)" }}>
                <div className="text-xs mb-2" style={{ color: "var(--admin-text-muted)" }}>
                  Subscription Plan at Order Time
                </div>
                <div className="font-medium" style={{ color: "var(--admin-text)" }}>
                  {getSubscriptionPlanDisplay(order.plan_at_order_time)}
                </div>
              </div>
              <div className="p-3 rounded-lg" style={{ background: "var(--admin-bg)", border: "1px solid var(--admin-border)" }}>
                <div className="text-xs mb-2" style={{ color: "var(--admin-text-muted)" }}>
                  Payment Method
                </div>
                <div className="font-medium" style={{ color: "var(--admin-text)" }}>
                  {getPaymentMethodDisplay(order.payment_method_at_order_time)}
                </div>
              </div>
              <div className="space-y-2 pt-2 border-t" style={{ borderColor: "var(--admin-border)" }}>
                <div className="flex justify-between text-sm">
                  <span style={{ color: "var(--admin-text-muted)" }}>Commission Rate:</span>
                  <span className="font-medium" style={{ color: "var(--admin-text)" }}>
                    {commissionBreakdown.rate}%
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span style={{ color: "var(--admin-text-muted)" }}>Commission Amount:</span>
                  <span className="font-medium text-red-600">
                    -{formatCurrency(commissionBreakdown.amount)}
                  </span>
                </div>
                <div className="flex justify-between text-sm pt-2 border-t font-semibold" style={{ borderColor: "var(--admin-border)" }}>
                  <span style={{ color: "var(--admin-text)" }}>Vendor Payable:</span>
                  <span className="text-green-600">
                    {formatCurrency(commissionBreakdown.vendorPayable)}
                  </span>
                </div>
              </div>
              {order.settlement_status && (
                <div className="mt-3 pt-3 border-t" style={{ borderColor: "var(--admin-border)" }}>
                  <div className="text-xs mb-1" style={{ color: "var(--admin-text-muted)" }}>
                    Settlement Status:
                  </div>
                  <StatusBadge status={order.settlement_status} />
                </div>
              )}
            </div>
          </div>

          {/* Settlement Management */}
          <div
            className="rounded-xl p-6"
            style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold" style={{ color: "var(--admin-text)" }}>
                Settlement Management
              </h2>
              <button
                onClick={() => {
                  setSettlementStatus(order.settlement_status || "pending");
                  setSettlementReference(order.payout_reference || "");
                  setSettlementAmount("");
                  setSettlementTransactionType("");
                  setSettlementNotes("");
                  setShowSettlementModal(true);
                }}
                className="px-4 py-2 rounded-lg font-medium text-sm"
                style={{ background: "var(--admin-secondary)", color: "white" }}
              >
                {order.settlement_status === "settled" ? "Update Settlement" : "Mark as Settled"}
              </button>
            </div>
            
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span style={{ color: "var(--admin-text-muted)" }}>Settlement Status:</span>
                <span>
                  {order.settlement_status ? (
                    <StatusBadge status={order.settlement_status} />
                  ) : (
                    <span style={{ color: "var(--admin-text-muted)" }}>Not Settled</span>
                  )}
                </span>
              </div>
              
              {order.payout_reference && (
                <div className="flex justify-between text-sm">
                  <span style={{ color: "var(--admin-text-muted)" }}>Payout Reference:</span>
                  <span className="font-mono text-xs" style={{ color: "var(--admin-text)" }}>
                    {order.payout_reference}
                  </span>
                </div>
              )}
              
              {order.settlement_id && order.settlement && (
                <div className="pt-3 border-t" style={{ borderColor: "var(--admin-border)" }}>
                  <div className="text-xs mb-2" style={{ color: "var(--admin-text-muted)" }}>
                    Linked Settlement:
                  </div>
                  <Link
                    href={`/dashboard/settlements/${order.settlement.id}`}
                    className="text-sm font-medium inline-block"
                    style={{ color: "var(--admin-secondary)" }}
                  >
                    View Settlement →
                  </Link>
                  {order.settlement.settlement_period_start && order.settlement.settlement_period_end && (
                    <div className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                      Period: {formatDate(order.settlement.settlement_period_start)} - {formatDate(order.settlement.settlement_period_end)}
                    </div>
                  )}
                </div>
              )}
              
              {/* Settlement Amount Info */}
              {order.payment_method_at_order_time && (
                <div className="pt-3 border-t" style={{ borderColor: "var(--admin-border)" }}>
                  <div className="text-xs mb-2 font-medium" style={{ color: "var(--admin-text-muted)" }}>
                    Payment Method: {getPaymentMethodDisplay(order.payment_method_at_order_time)}
                  </div>
                  {order.payment_method_at_order_time === "cod" || order.payment_method_at_order_time === "cash_on_delivery" ? (
                    <div className="p-3 rounded-lg text-xs" style={{ background: "var(--admin-warning-light)", color: "var(--admin-warning-dark)" }}>
                      <div className="font-semibold mb-1">💰 Cash on Delivery (COD)</div>
                      <div className="space-y-1">
                        <div>• Vendor collected: <span className="font-medium">{formatCurrency(order.total_amount)}</span> from customer</div>
                        <div>• Vendor owes to Admin: <span className="font-medium text-red-600">{formatCurrency(order.commission_amount || 0)}</span> (Commission)</div>
                        <div className="mt-2 pt-2 border-t" style={{ borderColor: "var(--admin-warning-dark)", opacity: 0.3 }}>
                          <strong>Settlement Direction:</strong> Vendor → Admin
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-lg text-xs" style={{ background: "var(--admin-info-light)", color: "var(--admin-info-dark)" }}>
                      <div className="font-semibold mb-1">💳 Online Payment (Razorpay/UPI/Bank)</div>
                      <div className="space-y-1">
                        <div>• Admin collected: <span className="font-medium">{formatCurrency(order.total_amount)}</span> from customer</div>
                        <div>• Commission deducted: <span className="font-medium text-red-600">-{formatCurrency(order.commission_amount || 0)}</span></div>
                        <div>• Admin owes to Vendor: <span className="font-medium text-green-600">{formatCurrency(order.vendor_payable || 0)}</span></div>
                        <div className="mt-2 pt-2 border-t" style={{ borderColor: "var(--admin-info-dark)", opacity: 0.3 }}>
                          <strong>Settlement Direction:</strong> Admin → Vendor
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Customer & Vendor Info */}
          <div
            className="rounded-xl p-6"
            style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}
          >
            <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
              Customer & Vendor
            </h2>
            <div className="space-y-4">
              <div>
                <p className="text-xs font-medium mb-2" style={{ color: "var(--admin-text-muted)" }}>
                  CUSTOMER
                </p>
                <div className="p-3 rounded-lg" style={{ background: "var(--admin-bg)", border: "1px solid var(--admin-border)" }}>
                  <p className="font-medium" style={{ color: "var(--admin-text)" }}>
                    {order.customer.full_name}
                  </p>
                  <p className="text-sm mt-1" style={{ color: "var(--admin-text-muted)" }}>
                    {order.customer.email}
                  </p>
                  {order.customer.phone && (
                    <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                      {order.customer.phone}
                    </p>
                  )}
                </div>
              </div>
              <div>
                <p className="text-xs font-medium mb-2" style={{ color: "var(--admin-text-muted)" }}>
                  VENDOR
                </p>
                <div className="p-3 rounded-lg" style={{ background: "var(--admin-bg)", border: "1px solid var(--admin-border)" }}>
                  <Link
                    href={`/dashboard/vendors/${order.vendor.id}`}
                    className="font-medium hover:underline block"
                    style={{ color: "var(--admin-secondary)" }}
                  >
                    {order.vendor.store_name}
                  </Link>
                  <p className="text-sm mt-1" style={{ color: "var(--admin-text-muted)" }}>
                    {order.vendor.email}
                  </p>
                  {order.vendor.phone && (
                    <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                      {order.vendor.phone}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Status Update Modal */}
      {showStatusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => {
            setShowStatusModal(false);
            setNewStatus("");
          }} />
          <div
            className="relative w-full max-w-md mx-4 p-6 rounded-xl animate-in fade-in zoom-in-95 duration-200"
            style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow-lg)" }}
          >
            <h3 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
              Update Order Status
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                  New Status
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                >
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="processing">Processing</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="returned">Returned</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                  Admin Notes (Optional)
                </label>
                <textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                  placeholder="Add notes about this status change..."
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowStatusModal(false);
                  setNewStatus("");
                }}
                className="flex-1 px-4 py-2.5 rounded-lg font-medium"
                style={{
                  background: "var(--admin-bg)",
                  color: "var(--admin-text)",
                  border: "1px solid var(--admin-border)",
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleStatusUpdate}
                disabled={!newStatus || updating}
                className="flex-1 px-4 py-2.5 rounded-lg font-medium text-white disabled:opacity-60"
                style={{ background: "var(--admin-secondary)" }}
              >
                {updating ? "Updating..." : "Update Status"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settlement Update Modal */}
      {showSettlementModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowSettlementModal(false)} />
          <div
            className="relative w-full max-w-lg mx-4 p-6 rounded-xl animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto"
            style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow-lg)" }}
          >
            <h3 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
              Update Settlement
            </h3>
            
            {/* Info Box */}
            <div className="mb-4 p-3 rounded-lg text-sm" style={{ 
              background: (order.payment_method_at_order_time === "cod" || order.payment_method_at_order_time === "cash_on_delivery") 
                ? "var(--admin-warning-light)" 
                : "var(--admin-info-light)", 
              color: (order.payment_method_at_order_time === "cod" || order.payment_method_at_order_time === "cash_on_delivery")
                ? "var(--admin-warning-dark)"
                : "var(--admin-info-dark)"
            }}>
              {order.payment_method_at_order_time === "cod" || order.payment_method_at_order_time === "cash_on_delivery" ? (
                <div>
                  <p className="font-semibold mb-1">💰 Cash on Delivery (COD) Order</p>
                  <p className="text-xs mb-2">Vendor collected full amount from customer. Vendor owes commission to admin.</p>
                  <p className="font-medium">
                    Expected Settlement Amount: <span className="text-red-600">{formatCurrency(order.commission_amount || 0)}</span>
                  </p>
                  <p className="text-xs mt-1 opacity-75">This is the commission amount vendor must pay to admin.</p>
                </div>
              ) : (
                <div>
                  <p className="font-semibold mb-1">💳 Online Payment (Razorpay/UPI/Bank)</p>
                  <p className="text-xs mb-2">Admin collected full amount from customer. Admin owes vendor their share after commission.</p>
                  <p className="font-medium">
                    Expected Settlement Amount: <span className="text-green-600">{formatCurrency(order.vendor_payable || 0)}</span>
                  </p>
                  <p className="text-xs mt-1 opacity-75">This is the amount admin must pay to vendor (Total - Commission).</p>
                </div>
              )}
            </div>

            <div className="space-y-4">
              {/* Settlement Status */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                  Settlement Status <span className="text-red-500">*</span>
                </label>
                <select
                  value={settlementStatus}
                  onChange={(e) => setSettlementStatus(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                >
                  <option value="pending">Pending</option>
                  <option value="settled">Settled</option>
                  <option value="refunded">Refunded</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              {/* Settlement Amount */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                  Settlement Amount (₹) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={settlementAmount}
                  onChange={(e) => setSettlementAmount(e.target.value)}
                  placeholder={
                    (order.payment_method_at_order_time === "cod" || order.payment_method_at_order_time === "cash_on_delivery")
                      ? `Expected: ${formatCurrency(order.commission_amount || 0)}`
                      : `Expected: ${formatCurrency(order.vendor_payable || 0)}`
                  }
                  required
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                />
                <div className="mt-1">
                  <p className="text-xs font-medium" style={{ color: "var(--admin-text-muted)" }}>
                    {order.payment_method_at_order_time === "cod" || order.payment_method_at_order_time === "cash_on_delivery" ? (
                      <>
                        <span className="text-red-600">Vendor pays to Admin:</span> {formatCurrency(order.commission_amount || 0)} (Commission)
                      </>
                    ) : (
                      <>
                        <span className="text-green-600">Admin pays to Vendor:</span> {formatCurrency(order.vendor_payable || 0)} (After commission deduction)
                      </>
                    )}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--admin-text-muted)" }}>
                    Order Total: {formatCurrency(order.total_amount)} | Commission: {formatCurrency(order.commission_amount || 0)}
                  </p>
                </div>
              </div>

              {/* Transaction Type */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                  Transaction Type
                </label>
                <select
                  value={settlementTransactionType}
                  onChange={(e) => setSettlementTransactionType(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                >
                  <option value="">Select transaction type</option>
                  <option value="upi">UPI</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="neft">NEFT</option>
                  <option value="rtgs">RTGS</option>
                  <option value="imps">IMPS</option>
                  <option value="cash">Cash</option>
                  <option value="cheque">Cheque</option>
                  <option value="other">Other</option>
                </select>
              </div>

              {/* Reference Number */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                  Reference Number / Transaction ID
                </label>
                <input
                  type="text"
                  value={settlementReference}
                  onChange={(e) => setSettlementReference(e.target.value)}
                  placeholder="Enter transaction reference, UPI ID, cheque number, etc."
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                />
              </div>

              {/* Settlement Notes */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                  Settlement Notes (Optional)
                </label>
                <textarea
                  value={settlementNotes}
                  onChange={(e) => setSettlementNotes(e.target.value)}
                  rows={3}
                  placeholder="Additional notes about this settlement..."
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowSettlementModal(false)}
                className="flex-1 px-4 py-2.5 rounded-lg font-medium"
                style={{
                  background: "var(--admin-bg)",
                  color: "var(--admin-text)",
                  border: "1px solid var(--admin-border)",
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleSettlementUpdate}
                disabled={!settlementStatus || updating}
                className="flex-1 px-4 py-2.5 rounded-lg font-medium text-white disabled:opacity-60"
                style={{ background: "var(--admin-secondary)" }}
              >
                {updating ? "Updating..." : "Update Settlement"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
