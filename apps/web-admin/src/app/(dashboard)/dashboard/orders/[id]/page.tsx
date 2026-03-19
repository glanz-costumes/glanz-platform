/**
 * Order Detail Page - Shopify-Inspired Design
 * Clean, professional, MNC-level UX with organized information layout
 */

"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { calculateCommission } from "@/lib/commission-calculator";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { PaymentStatusBadge } from "@/components/orders/payment-status-badge";
import { formatCurrency, formatDate, formatCurrencyPDF, formatInvoiceDate } from "@/domain/orders/utils";
import { useOrderDetail } from "@/domain/orders/hooks/use-order-detail";
import type { Order, Payment, OrderItem } from "@/domain/orders/types";


export default function OrderDetailPage() {
  const params = useParams();
  const orderId = params.id as string;

  const {
    order,
    loading,
    error,
    updating,
    verifyingPayment,
    markingPaymentPaid,
    refetch,
    updateStatus,
    updateSettlement,
    verifyPayment,
    markPaymentPaid,
  } = useOrderDetail({ orderId });

  // UI state
  const [showStatusModal, setShowStatusModal] = React.useState(false);
  const [showSettlementModal, setShowSettlementModal] = React.useState(false);
  const [newStatus, setNewStatus] = React.useState("");
  const [adminNotes, setAdminNotes] = React.useState("");
  
  // Settlement form state
  const [settlementStatus, setSettlementStatus] = React.useState("");
  const [settlementAmount, setSettlementAmount] = React.useState("");
  const [settlementTransactionType, setSettlementTransactionType] = React.useState("");
  const [settlementReference, setSettlementReference] = React.useState("");
  const [settlementNotes, setSettlementNotes] = React.useState("");
  const [showCustomerVendor, setShowCustomerVendor] = React.useState(false);
  const [showShipping, setShowShipping] = React.useState(false);
  const [courierPartnerName, setCourierPartnerName] = React.useState("");
  const [awbId, setAwbId] = React.useState("");
  const [trackingNumber, setTrackingNumber] = React.useState("");
  const [trackingUrl, setTrackingUrl] = React.useState("");
  const [courierNotes, setCourierNotes] = React.useState("");
  const [weight, setWeight] = React.useState("");
  const [deliveryStation, setDeliveryStation] = React.useState("");
  const [sector, setSector] = React.useState("");
  const [sortZone, setSortZone] = React.useState("");
  const [labelSize, setLabelSize] = React.useState("LARGE");

  // Initialize form values when order loads
  React.useEffect(() => {
    if (order) {
      setAdminNotes(order.admin_notes || "");
      setSettlementStatus(order.settlement_status || "pending");
      setSettlementReference(order.payout_reference || "");
    }
  }, [order]);

  const generateInvoice = async () => {
    if (!order) return;

    try {
      // Fetch vendor address/GST details on-demand
      const supabase = (await import("@glanz/supabase-client")).createBrowserClient();
      let vendorDetails: any = null;
      if (order.vendor?.id) {
        const { data } = await supabase
          .from("vendors")
          .select("store_name, business_name, address_line1, address_line2, city, state, pincode, gst_number, pan_number")
          .eq("id", order.vendor.id)
          .single();
        vendorDetails = data;
      }

      const { generateInvoicePDF } = await import("@/lib/generate-invoice");
      const blob = await generateInvoicePDF({
        id: order.id,
        order_number: order.order_number,
        invoice_number: (order as any).invoice_number,
        created_at: order.created_at,
        total_amount: Number(order.total_amount || 0),
        subtotal: Number(order.subtotal || 0),
        tax_amount: Number(order.tax_amount || 0),
        shipping_amount: Number(order.shipping_amount || 0),
        discount_amount: Number(order.discount_amount || 0),
        commission_amount: Number(order.commission_amount || 0),
        vendor_payable: Number(order.vendor_payable || 0),
        coupon_code: order.coupon?.code,
        coupon_name: order.coupon?.name,
        payment_status: order.payments?.[0]?.status || null,
        items: (order.items || []).map(item => ({
          product_name: item.product_name,
          variant_name: item.variant_name,
          hsn_code: (item as any).hsn_code,
          quantity: item.quantity,
          unit_price: item.unit_price,
          total_price: item.total_price,
          variant: (item as any).variant || null,
        })),
        shipping_address: order.shipping_address || undefined,
        vendor: vendorDetails || {
          store_name: order.vendor?.store_name,
          business_name: order.vendor?.business_name,
        },
        customer_name: order.customer?.full_name || "Customer",
      });

      const pdfUrl = URL.createObjectURL(blob);

      // Trigger download
      const link = document.createElement("a");
      link.href = pdfUrl;
      link.download = `Invoice-${(order as any).invoice_number || order.order_number}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Attempt to open in new tab
      setTimeout(() => {
        window.open(pdfUrl, "_blank");
      }, 100);

      toast.success("Invoice downloaded successfully");
    } catch (error: any) {
      console.error("Invoice generation error:", error);
      toast.error("Failed to generate invoice", { description: error.message });
    }
  };

  const handleStatusUpdate = async () => {
    if (!newStatus || !order) return;

    // Validate required fields when status is "shipped"
    if (newStatus === "shipped") {
      const hasCourierInfo = (courierPartnerName && courierPartnerName.trim()) || 
                             (order.courier_partner_name && order.courier_partner_name.trim());
      
      const hasAwbId = (awbId && awbId.trim()) || (order.awb_id && order.awb_id.trim());
      const hasTrackingNumber = (trackingNumber && trackingNumber.trim()) || (order.tracking_number && order.tracking_number.trim());

      if (!hasCourierInfo) {
        toast.error("Courier Partner required", { description: "Please provide Courier Partner Name" });
        return;
      }
      if (!hasAwbId) {
        toast.error("AWB ID required", { description: "Please provide AWB ID for the label" });
        return;
      }
      if (!hasTrackingNumber) {
        toast.error("Tracking Number required", { description: "Please provide a Tracking Number for the customer" });
        return;
      }

      if (!weight.trim()) {
        toast.error("Weight required", { description: "Please provide package weight for the label" });
        return;
      }
      if (!deliveryStation.trim()) {
        toast.error("Delivery Station required", { description: "Please provide delivery station for the label" });
        return;
      }
      if (!sector.trim()) {
        toast.error("Sector required", { description: "Please provide sector for the label" });
        return;
      }
      if (!sortZone.trim()) {
        toast.error("Sort Zone required", { description: "Please provide sort zone for the label" });
        return;
      }
    }

    try {
      await updateStatus({
        status: newStatus,
        adminNotes: adminNotes || undefined,
        courierPartnerName: courierPartnerName || undefined,
        awbId: awbId || undefined,
        trackingNumber: trackingNumber || undefined,
        trackingUrl: trackingUrl || undefined,
        courierNotes: courierNotes || undefined,
        weight: weight ? parseFloat(weight) : undefined,
        deliveryStation: deliveryStation || undefined,
        sector: sector || undefined,
        sortZone: sortZone || undefined,
        labelSize: labelSize || undefined,
      });
      setShowStatusModal(false);
      setNewStatus("");
      setAdminNotes("");
      setCourierPartnerName("");
      setAwbId("");
      setTrackingNumber("");
      setTrackingUrl("");
      setCourierNotes("");
      setWeight("");
      setDeliveryStation("");
      setSector("");
      setSortZone("");
      setLabelSize("LARGE");
    } catch (err) {
      // Error already handled in hook
    }
  };

  const handleSettlementUpdate = async () => {
    if (!order) return;

    try {
      await updateSettlement({
        settlementStatus,
        settlementAmount: settlementAmount || undefined,
        settlementTransactionType: settlementTransactionType || undefined,
        settlementReference: settlementReference || undefined,
        settlementNotes: settlementNotes || undefined,
      });
      setShowSettlementModal(false);
    } catch (err) {
      // Error already handled in hook
    }
  };


  const getPaymentMethodDisplay = (method: string | null) => {
    if (!method) return "N/A";
    if (method === "razorpay") return "Razorpay";
    if (method === "stripe") return "Online";
    // Legacy COD orders: show as Online for consistency (admin no longer uses COD)
    if (method === "cash_on_delivery" || method === "cod") return "Online";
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
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div
            className="w-8 h-8 border-4 rounded-full animate-spin mx-auto"
            style={{ borderColor: "var(--admin-border)", borderTopColor: "var(--admin-secondary)" }}
          />
          <p className="mt-4 text-sm" style={{ color: "var(--admin-text-muted)" }}>
            Loading order details...
          </p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="text-center py-16">
        <p className="text-lg font-medium mb-2" style={{ color: "var(--admin-error)" }}>
          Order not found
        </p>
        <Link 
          href="/dashboard/orders" 
          className="text-sm inline-flex items-center gap-1 hover:underline"
          style={{ color: "var(--admin-secondary)" }}
        >
          ← Back to Orders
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

  const primaryPayment = order.payments?.[0] || null;
  const isCOD = order.payment_method_at_order_time === "cod" || order.payment_method_at_order_time === "cash_on_delivery";
  const customerPaid = primaryPayment?.status === "completed" || isCOD;
  const orderStatuses = ["pending", "placed", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned", "refunded"];
  const currentStatusIndex = orderStatuses.indexOf(order.status);

  return (
    <div className="max-w-7xl mx-auto">
      {/* Breadcrumb - Cleaner */}
      <div className="mb-4">
        <Link
          href="/dashboard/orders"
          className="inline-flex items-center gap-1.5 text-sm hover:underline transition-colors"
          style={{ color: "var(--admin-text-muted)" }}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Orders
        </Link>
      </div>

      {/* Header Section - Shopify Style */}
      <div 
        className="rounded-xl border p-6 mb-6"
        style={{ 
          background: "var(--admin-bg-card)", 
          borderColor: "var(--admin-border)",
          boxShadow: "var(--admin-shadow-sm)"
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
                Order {order.order_number}
              </h1>
              <OrderStatusBadge status={order.status} />
            </div>
            <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
              Placed on {formatDate(order.created_at)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => generateInvoice()}
              className="px-4 py-2 rounded-lg text-sm font-medium transition-colors hover:opacity-90 border"
              style={{
                borderColor: "var(--admin-border)",
                color: "var(--admin-text)",
                background: "var(--admin-bg-card)",
              }}
            >
              <svg className="w-4 h-4 inline-block mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Download Invoice
            </button>
            <button
              onClick={() => {
                setNewStatus(order.status);
                setCourierPartnerName(order.courier_partner_name || "");
                setAwbId(order.awb_id || "");
                setTrackingNumber(order.tracking_number || "");
                setCourierNotes(order.courier_notes || "");
                setWeight(order.weight?.toString() || "");
                setDeliveryStation(order.delivery_station || "");
                setSector(order.sector || "");
                setSortZone(order.sort_zone || "");
                setLabelSize(order.label_size || "LARGE");
                setShowStatusModal(true);
              }}
              className="px-4 py-2 rounded-lg text-sm font-medium transition-colors hover:opacity-90"
              style={{
                background: "var(--admin-secondary)",
                color: "#fff",
              }}
            >
              Update Status
            </button>
          </div>
        </div>
      </div>

      {/* 2. Settlement Summary - DOMINANT BLOCK (MOST IMPORTANT) */}
      <div 
        className="rounded-xl border p-6 mb-6"
        style={{ 
          background: "var(--admin-bg-card)", 
          borderColor: "var(--admin-border)",
          boxShadow: "var(--admin-shadow-lg)",
          borderWidth: "2px"
        }}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-bold" style={{ color: "var(--admin-text)" }}>
            SETTLEMENT SUMMARY
          </h2>
          {order.settlement_status !== "settled" && (isCOD || primaryPayment?.status === "completed") && order.status === "delivered" && (
            <button
              onClick={() => {
                setSettlementStatus(order.settlement_status || "pending");
                setSettlementReference(order.payout_reference || "");
                setSettlementAmount("");
                setSettlementTransactionType("");
                setSettlementNotes("");
                setShowSettlementModal(true);
              }}
              className="px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors hover:opacity-90"
              style={{
                background: "var(--admin-secondary)",
                color: "#fff",
              }}
            >
              {isCOD ? "Mark Commission Received" : `Mark ₹${Math.round(commissionBreakdown.vendorPayable)} as Paid to Vendor`}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide mb-1" style={{ color: "var(--admin-text-muted)" }}>
                Payment Mode
              </p>
              <p className="text-base font-semibold" style={{ color: "var(--admin-text)" }}>
                {getPaymentMethodDisplay(order.payment_method_at_order_time)}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide mb-1" style={{ color: "var(--admin-text-muted)" }}>
                Plan
              </p>
              <p className="text-base font-semibold" style={{ color: "var(--admin-text)" }}>
                {getSubscriptionPlanDisplay(order.plan_at_order_time)} ({commissionBreakdown.rate}%)
              </p>
            </div>
          </div>
          
          <div className="space-y-3 p-4 rounded-lg border" style={{ background: "var(--admin-bg)", borderColor: "var(--admin-border)" }}>
            {isCOD ? (
              <>
                <div className="flex justify-between">
                  <span className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Customer Paid:</span>
                  <span className="text-sm font-semibold" style={{ color: "var(--admin-text)" }}>
                    Vendor directly
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t" style={{ borderColor: "var(--admin-border)" }}>
                  <span className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Commission Due to Admin:</span>
                  <span className="text-sm font-bold" style={{ color: "var(--admin-error-dark)" }}>
                    {formatCurrency(commissionBreakdown.amount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Vendor Owes Admin:</span>
                  <span className="text-sm font-bold" style={{ color: "var(--admin-error-dark)" }}>
                    {formatCurrency(commissionBreakdown.amount)}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-between">
                  <span className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Customer paid (Razorpay):</span>
                  <span className="text-sm font-semibold" style={{ color: "var(--admin-text)" }}>
                    {formatCurrency(order.total_amount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Commission (admin keeps):</span>
                  <span className="text-sm font-semibold" style={{ color: "var(--admin-error-dark)" }}>
                    −{formatCurrency(commissionBreakdown.amount)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t" style={{ borderColor: "var(--admin-border)" }}>
                  <span className="text-base font-semibold" style={{ color: "var(--admin-text)" }}>Vendor payable (admin pays vendor):</span>
                  <span className="text-lg font-bold" style={{ color: "var(--admin-success-dark)" }}>
                    {formatCurrency(commissionBreakdown.vendorPayable)}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Money Flow - Single flow: Customer → Admin (Razorpay) → Admin pays Vendor */}
        <div className="mb-5 p-4 rounded-lg border" style={{ background: "var(--admin-bg)", borderColor: "var(--admin-border)" }}>
          <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: "var(--admin-text-muted)" }}>
            Money Flow
          </p>
          <p className="text-base font-semibold" style={{ color: "var(--admin-text)" }}>
            {isCOD
              ? "Customer → Vendor → Admin (Commission)"
              : "Customer → Admin → Vendor"}
          </p>
          {!isCOD && (
            <p className="text-sm mt-1" style={{ color: "var(--admin-text-muted)" }}>
              Customer paid via Razorpay. Settlement: admin pays vendor (vendor payable).
            </p>
          )}
        </div>

        {/* Settlement Status */}
        <div className="flex items-center justify-between pt-4 border-t" style={{ borderColor: "var(--admin-border)" }}>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: "var(--admin-text-muted)" }}>
              Settlement Status:
            </p>
            {order.settlement_status ? (
              <OrderStatusBadge status={order.settlement_status} />
            ) : (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium" style={{ 
                background: "var(--admin-warning-light)", 
                color: "var(--admin-warning-dark)" 
              }}>
                ⏳ Pending
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Single Column Layout for Remaining Sections */}
      <div className="space-y-6">
        {/* 3. Order Items - Operational Clarity */}
        <div
          className="rounded-xl border"
          style={{ 
            background: "var(--admin-bg-card)", 
            borderColor: "var(--admin-border)",
            boxShadow: "var(--admin-shadow-sm)"
          }}
        >
          <div className="p-5 border-b" style={{ borderColor: "var(--admin-border)" }}>
            <h2 className="text-lg font-semibold" style={{ color: "var(--admin-text)" }}>
              ORDER ITEMS ({order.items.length})
            </h2>
          </div>
            <div className="divide-y" style={{ borderColor: "var(--admin-border)" }}>
              {order.items.map((item, index) => (
                <div
                  key={item.id}
                  className="p-5 flex items-start gap-4 hover:bg-opacity-50 transition-colors"
                  style={{ background: index % 2 === 0 ? "transparent" : "var(--admin-bg)" }}
                >
                  {item.product_image_url && (
                    <div className="flex-shrink-0">
                      <img
                        src={item.product_image_url}
                        alt={item.product_name}
                        className="w-16 h-16 object-cover rounded-lg border"
                        style={{ borderColor: "var(--admin-border)" }}
                      />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    {item.product_id ? (
                      <Link
                        href={`/dashboard/products/${item.product_id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="font-medium text-sm mb-1 hover:underline block transition-colors"
                        style={{ color: "var(--admin-secondary)" }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.opacity = "0.8";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.opacity = "1";
                        }}
                      >
                        {item.product_name}
                      </Link>
                    ) : (
                      <p className="font-medium text-sm mb-1" style={{ color: "var(--admin-text)" }}>
                        {item.product_name}
                      </p>
                    )}
                    {item.variant_name && (
                      <p className="text-xs mb-2" style={{ color: "var(--admin-text-muted)" }}>
                        {item.variant_name}
                      </p>
                    )}
                    <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                      Qty: {item.quantity} × {formatCurrency(item.unit_price)}
                    </p>
                    {item.is_returned && (
                      <span 
                        className="inline-block mt-2 text-xs px-2 py-0.5 rounded" 
                        style={{ 
                          background: "var(--admin-error-light)", 
                          color: "var(--admin-error-dark)" 
                        }}
                      >
                        Returned
                      </span>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-semibold text-sm" style={{ color: "var(--admin-text)" }}>
                      Item Total: {formatCurrency(item.total_price)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary Breakdown */}
            <div className="p-5 border-t" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
              <div className="max-w-xs ml-auto space-y-3">
                <div className="flex justify-between text-sm">
                  <span style={{ color: "var(--admin-text-muted)" }}>Subtotal:</span>
                  <span className="font-semibold" style={{ color: "var(--admin-text)" }}>
                    {formatCurrency(order.subtotal + order.tax_amount)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span style={{ color: "var(--admin-text-muted)" }}>Shipping:</span>
                  <span className="font-semibold" style={{ color: "var(--admin-text)" }}>
                    {order.shipping_amount === 0 ? "FREE" : formatCurrency(order.shipping_amount)}
                  </span>
                </div>
                {order.discount_amount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span style={{ color: "var(--admin-text-muted)" }}>
                      {order.coupon ? `Discount (${order.coupon.code}):` : "Discount:"}
                    </span>
                    <span className="font-semibold text-green-600">
                      -{formatCurrency(order.discount_amount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center pt-3 border-t" style={{ borderColor: "var(--admin-border)" }}>
                  <span className="text-base font-bold" style={{ color: "var(--admin-text)" }}>Total:</span>
                  <span className="text-xl font-bold" style={{ color: "var(--admin-secondary)" }}>
                    {formatCurrency(order.total_amount)}
                  </span>
                </div>
              </div>
            </div>
          </div>

        {/* 4. Payment Details - Verification Only */}
        {order.payments.length > 0 && (
          <div
            className="rounded-xl border p-5"
            style={{ 
              background: "var(--admin-bg-card)", 
              borderColor: "var(--admin-border)",
              boxShadow: "var(--admin-shadow-sm)"
            }}
          >
            <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
              PAYMENT DETAILS
            </h2>
            <div className="space-y-4">
              {order.payments.map((payment) => (
                <div
                  key={payment.id}
                  className="p-4 rounded-lg border"
                  style={{ 
                    background: "var(--admin-bg)", 
                    borderColor: "var(--admin-border)" 
                  }}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <p className="font-medium text-sm mb-2" style={{ color: "var(--admin-text)" }}>
                        Gateway: {payment.gateway === "razorpay" ? "Razorpay" : payment.gateway === "cash_on_delivery" ? "Online" : payment.gateway}
                      </p>
                      <PaymentStatusBadge payment={payment} />
                    </div>
                    <p className="text-lg font-semibold" style={{ color: "var(--admin-text)" }}>
                      Amount: {formatCurrency(payment.amount)}
                    </p>
                  </div>
                  
                  {payment.gateway === "razorpay" && payment.status !== "completed" && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {payment.gateway_payment_id && (
                        <button
                          onClick={() => verifyPayment(payment)}
                          disabled={verifyingPayment === payment.id || markingPaymentPaid === payment.id}
                          className="px-4 py-2 rounded-lg text-sm font-medium text-white transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                          style={{ background: "var(--admin-secondary)" }}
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
                      )}
                      <button
                        onClick={() => markPaymentPaid(payment)}
                        disabled={verifyingPayment === payment.id || markingPaymentPaid === payment.id}
                        className="px-4 py-2 rounded-lg text-sm font-medium text-white transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                        style={{ background: "var(--admin-success-dark)" }}
                      >
                        {markingPaymentPaid === payment.id ? (
                          <span className="flex items-center gap-2">
                            <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Marking…
                          </span>
                        ) : (
                          "Mark as paid"
                        )}
                      </button>
                    </div>
                  )}
                  
                  {payment.gateway_payment_id && (
                    <div className="mt-3 pt-3 border-t space-y-1.5" style={{ borderColor: "var(--admin-border)" }}>
                      <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                        <span className="font-medium">Payment ID:</span>{" "}
                        <span className="font-mono">{payment.gateway_payment_id}</span>
                      </p>
                      {payment.transaction_id && (
                        <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                          <span className="font-medium">Transaction ID:</span>{" "}
                          <span className="font-mono">{payment.transaction_id}</span>
                        </p>
                      )}
                      {payment.paid_at && (
                        <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                          <span className="font-medium">Paid:</span> {formatDate(payment.paid_at)}
                        </p>
                      )}
                      {payment.receipt_url && (
                        <a
                          href={payment.receipt_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs inline-block mt-1 hover:underline"
                          style={{ color: "var(--admin-secondary)" }}
                        >
                          View Receipt →
                        </a>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. Order Status Timeline - Visual Timeline */}
        <div
          className="rounded-xl border p-5"
          style={{ 
            background: "var(--admin-bg-card)", 
            borderColor: "var(--admin-border)",
            boxShadow: "var(--admin-shadow-sm)"
          }}
        >
          <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
            ORDER TIMELINE
          </h2>
          <div className="space-y-3">
            {orderStatuses.map((status, index) => {
              const isCompleted = index <= currentStatusIndex;
              const isCurrent = index === currentStatusIndex;
              return (
                <div key={status} className="flex items-center gap-3">
                  <div 
                    className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{
                      background: isCompleted ? "var(--admin-success-dark)" : "var(--admin-bg)",
                      border: `2px solid ${isCompleted ? "var(--admin-success-dark)" : "var(--admin-border)"}`,
                      color: isCompleted ? "#fff" : "var(--admin-text-muted)"
                    }}
                  >
                    {isCompleted ? (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <div className="w-2 h-2 rounded-full" style={{ background: "var(--admin-border)" }} />
                    )}
                  </div>
                  <div className="flex-1">
                    <p 
                      className="text-sm font-medium"
                      style={{ 
                        color: isCurrent ? "var(--admin-text)" : isCompleted ? "var(--admin-text)" : "var(--admin-text-muted)",
                        fontWeight: isCurrent ? "600" : "400"
                      }}
                    >
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </p>
                    {status === "pending" && order.created_at && (
                      <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                        {formatDate(order.created_at)}
                      </p>
                    )}
                    {status === "placed" && primaryPayment?.paid_at && (
                      <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                        {formatDate(primaryPayment.paid_at)}
                      </p>
                    )}
                    {status === "shipped" && order.shipped_at && (
                      <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                        {formatDate(order.shipped_at)}
                      </p>
                    )}
                    {status === "delivered" && order.delivered_at && (
                      <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                        {formatDate(order.delivered_at)}
                      </p>
                    )}
                  </div>
                  {isCurrent && (
                    <button
                      onClick={() => {
                        setNewStatus(order.status);
                        setShowStatusModal(true);
                      }}
                      className="text-xs px-3 py-1 rounded border hover:opacity-80 transition-colors"
                      style={{
                        background: "var(--admin-bg)",
                        borderColor: "var(--admin-border)",
                        color: "var(--admin-text)"
                      }}
                    >
                      Update
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 6. Customer & Vendor - Collapsible */}
        <div
          className="rounded-xl border"
          style={{ 
            background: "var(--admin-bg-card)", 
            borderColor: "var(--admin-border)",
            boxShadow: "var(--admin-shadow-sm)"
          }}
        >
          <button
            onClick={() => setShowCustomerVendor(!showCustomerVendor)}
            className="w-full p-5 flex items-center justify-between hover:bg-opacity-50 transition-colors"
            style={{ background: "transparent" }}
          >
            <h2 className="text-lg font-semibold" style={{ color: "var(--admin-text)" }}>
              CUSTOMER & VENDOR
            </h2>
            <svg
              className={`w-5 h-5 transition-transform ${showCustomerVendor ? 'rotate-180' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              style={{ color: "var(--admin-text-muted)" }}
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          {showCustomerVendor && (
            <div className="px-5 pb-5 border-t" style={{ borderColor: "var(--admin-border)" }}>
              <div className="pt-5 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: "var(--admin-text-muted)" }}>
                    CUSTOMER
                  </p>
                  <div className="p-3 rounded-lg border" style={{ background: "var(--admin-bg)", borderColor: "var(--admin-border)" }}>
                    <p className="font-medium text-sm mb-1" style={{ color: "var(--admin-text)" }}>
                      {order.customer.full_name}
                    </p>
                    <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                      {order.customer.email}
                    </p>
                    {order.customer.phone && (
                      <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                        {order.customer.phone}
                      </p>
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: "var(--admin-text-muted)" }}>
                    VENDOR
                  </p>
                  <div className="p-3 rounded-lg border" style={{ background: "var(--admin-bg)", borderColor: "var(--admin-border)" }}>
                    <Link
                      href={`/dashboard/vendors/${order.vendor.id}`}
                      className="font-medium text-sm hover:underline block mb-1"
                      style={{ color: "var(--admin-secondary)" }}
                    >
                      {order.vendor.store_name}
                    </Link>
                    <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                      {order.vendor.email}
                    </p>
                    {order.vendor.phone && (
                      <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                        {order.vendor.phone}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 7. Shipping Address - Collapsible */}
        {order.shipping_address && (
          <div
            className="rounded-xl border"
            style={{ 
              background: "var(--admin-bg-card)", 
              borderColor: "var(--admin-border)",
              boxShadow: "var(--admin-shadow-sm)"
            }}
          >
            <button
              onClick={() => setShowShipping(!showShipping)}
              className="w-full p-5 flex items-center justify-between hover:bg-opacity-50 transition-colors"
              style={{ background: "transparent" }}
            >
              <h2 className="text-lg font-semibold" style={{ color: "var(--admin-text)" }}>
                SHIPPING ADDRESS
              </h2>
              <svg
                className={`w-5 h-5 transition-transform ${showShipping ? 'rotate-180' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                style={{ color: "var(--admin-text-muted)" }}
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {showShipping && (
              <div className="px-5 pb-5 border-t" style={{ borderColor: "var(--admin-border)" }}>
                <div className="pt-5 p-4 rounded-lg border text-sm leading-relaxed" style={{ 
                  background: "var(--admin-bg)", 
                  borderColor: "var(--admin-border)",
                  color: "var(--admin-text)"
                }}>
                  {typeof order.shipping_address === "string" ? (
                    <pre className="whitespace-pre-wrap font-sans">{order.shipping_address}</pre>
                  ) : (
                    <div className="space-y-1">
                      {order.shipping_address.full_name && (
                        <p className="font-medium">{order.shipping_address.full_name}</p>
                      )}
                      {order.shipping_address.address_line1 && (
                        <p>{order.shipping_address.address_line1}</p>
                      )}
                      {order.shipping_address.address_line2 && (
                        <p>{order.shipping_address.address_line2}</p>
                      )}
                      <p>
                        {[
                          order.shipping_address.city,
                          order.shipping_address.state,
                          order.shipping_address.pincode
                        ].filter(Boolean).join(", ")}
                      </p>
                      {order.shipping_address.country && (
                        <p>{order.shipping_address.country}</p>
                      )}
                      {order.shipping_address.phone && (
                        <p className="mt-2 pt-2 border-t" style={{ borderColor: "var(--admin-border)" }}>
                          Phone: {order.shipping_address.phone}
                        </p>
                      )}
                    </div>
                  )}
                </div>
                {/* Courier Information */}
                {(order.courier_partner_name || order.awb_id || order.tracking_number || order.tracking_url) && (
                  <div className="mt-4 pt-4 border-t space-y-2" style={{ borderColor: "var(--admin-border)" }}>
                    {order.courier_partner_name && (
                      <p className="text-sm">
                        <span className="font-medium" style={{ color: "var(--admin-text-muted)" }}>Courier Partner:</span>{" "}
                        <span style={{ color: "var(--admin-text)" }}>{order.courier_partner_name}</span>
                      </p>
                    )}
                    {order.awb_id && (
                      <p className="text-sm">
                        <span className="font-medium" style={{ color: "var(--admin-text-muted)" }}>AWB ID:</span>{" "}
                        <span className="font-mono" style={{ color: "var(--admin-text)" }}>{order.awb_id}</span>
                      </p>
                    )}
                    {order.tracking_number && (
                      <p className="text-sm">
                        <span className="font-medium" style={{ color: "var(--admin-text-muted)" }}>Tracking Number:</span>{" "}
                        <span style={{ color: "var(--admin-text)" }}>{order.tracking_number}</span>
                      </p>
                    )}
                    {order.tracking_url && (
                      <a
                        href={order.tracking_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm hover:underline inline-block"
                        style={{ color: "var(--admin-secondary)" }}
                      >
                        Track Package →
                      </a>
                    )}
                  </div>
                )}
                {order.courier_notes && (
                  <div className="mt-4 pt-4 border-t" style={{ borderColor: "var(--admin-border)" }}>
                    <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: "var(--admin-text-muted)" }}>
                      Courier Notes
                    </p>
                    <p className="text-sm p-3 rounded-lg" style={{ background: "var(--admin-bg)", color: "var(--admin-text)" }}>
                      {order.courier_notes}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Notes Section - Only if exists */}
        {(order.customer_notes || order.vendor_notes || order.admin_notes) && (
          <div
            className="rounded-xl border p-5"
            style={{ 
              background: "var(--admin-bg-card)", 
              borderColor: "var(--admin-border)",
              boxShadow: "var(--admin-shadow-sm)"
            }}
          >
            <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
              NOTES
            </h2>
            <div className="space-y-4">
              {order.customer_notes && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: "var(--admin-text-muted)" }}>
                    Customer Notes
                  </p>
                  <p className="text-sm p-3 rounded-lg" style={{ background: "var(--admin-bg)", color: "var(--admin-text)" }}>
                    {order.customer_notes}
                  </p>
                </div>
              )}
              {order.vendor_notes && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: "var(--admin-text-muted)" }}>
                    Vendor Notes
                  </p>
                  <p className="text-sm p-3 rounded-lg" style={{ background: "var(--admin-bg)", color: "var(--admin-text)" }}>
                    {order.vendor_notes}
                  </p>
                </div>
              )}
              {order.admin_notes && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: "var(--admin-text-muted)" }}>
                    Admin Notes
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

      {/* Status Update Modal */}
      {showStatusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => {
            setShowStatusModal(false);
            setNewStatus("");
            setAdminNotes("");
            setCourierPartnerName("");
            setAwbId("");
            setTrackingNumber("");
            setCourierNotes("");
            setWeight("");
            setDeliveryStation("");
            setSector("");
            setSortZone("");
            setLabelSize("LARGE");
          }} />
          <div
            className="relative w-full max-w-md mx-4 rounded-xl animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col"
            style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow-lg)" }}
          >
            <div className="p-6 border-b" style={{ borderColor: "var(--admin-border)" }}>
              <h3 className="text-lg font-semibold" style={{ color: "var(--admin-text)" }}>
                Update Order Status
              </h3>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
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
                    <option value="pending">Placed / Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="processing">Processing</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="returned">Returned</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>
                {newStatus === "shipped" && (
                  <>
                    <div className="p-3 rounded-lg mb-4 text-sm" style={{ 
                      background: "var(--admin-info-light)", 
                      color: "var(--admin-info-dark)",
                      border: "1px solid var(--admin-info)"
                    }}>
                      <p className="font-semibold mb-1">📦 Shipping Information Required</p>
                      <p className="text-xs">Please provide at least one of the following: Courier Partner Name or AWB ID</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                        Courier Partner Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={courierPartnerName}
                        onChange={(e) => setCourierPartnerName(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border outline-none"
                        style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                        placeholder="e.g., FedEx, DHL, India Post, BlueDart, Delhivery, DTDC"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                        AWB ID <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={awbId}
                        onChange={(e) => setAwbId(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border outline-none"
                        style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                        placeholder="Enter AWB ID for shipping label"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                        Tracking Number <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={trackingNumber}
                        onChange={(e) => setTrackingNumber(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border outline-none"
                        style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                        placeholder="Enter tracking number for customer"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                        Courier Notes (Optional)
                      </label>
                      <textarea
                        value={courierNotes}
                        onChange={(e) => setCourierNotes(e.target.value)}
                        rows={2}
                        className="w-full px-3 py-2 rounded-lg border outline-none"
                        style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                        placeholder="Additional notes about shipping/courier..."
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                        Tracking URL (Optional)
                      </label>
                      <input
                        type="url"
                        value={trackingUrl}
                        onChange={(e) => setTrackingUrl(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border outline-none"
                        style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                        placeholder="https://..."
                      />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                          Weight (kg) <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="number"
                          step="0.001"
                          value={weight}
                          onChange={(e) => setWeight(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border outline-none"
                          style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                          placeholder="0.260"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                          Label Size
                        </label>
                        <select
                          value={labelSize}
                          onChange={(e) => setLabelSize(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border outline-none"
                          style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                        >
                          <option value="LARGE">LARGE</option>
                          <option value="MEDIUM">MEDIUM</option>
                          <option value="SMALL">SMALL</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                          Delivery Station <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={deliveryStation}
                          onChange={(e) => setDeliveryStation(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border outline-none"
                          style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                          placeholder="e.g. MUMV"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                          Sector <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={sector}
                          onChange={(e) => setSector(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border outline-none"
                          style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                          placeholder="e.g. S-20"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                        Sort Zone <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={sortZone}
                        onChange={(e) => setSortZone(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border outline-none"
                        style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                        placeholder="e.g. MUMV"
                      />
                    </div>
                  </>
                )}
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
            </div>

            <div className="p-6 border-t flex gap-3" style={{ borderColor: "var(--admin-border)" }}>
              <button
                onClick={() => {
                  setShowStatusModal(false);
                  setNewStatus("");
                  setAdminNotes("");
                  setCourierPartnerName("");
                  setAwbId("");
                  setTrackingNumber("");
                  setCourierNotes("");
                  setWeight("");
                  setDeliveryStation("");
                  setSector("");
                  setSortZone("");
                  setLabelSize("LARGE");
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
                disabled={
                  !newStatus || 
                  updating || 
                  (newStatus === "shipped" && 
                    !courierPartnerName.trim() && 
                    !awbId.trim() && 
                   !order.courier_partner_name && 
                   !order.awb_id &&
                   !trackingNumber.trim() &&
                   !order.tracking_number) ||
                  (newStatus === "shipped" && 
                   (!weight.trim() || !deliveryStation.trim() || !sector.trim() || !sortZone.trim()))
                }
                className="flex-1 px-4 py-2.5 rounded-lg font-medium text-white disabled:opacity-60 disabled:cursor-not-allowed"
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
            
            {/* Info Box: Vendor payable (admin pays vendor) or Commission collected (legacy COD) */}
            <div className="mb-4 p-3 rounded-lg text-sm" style={{ 
              background: "var(--admin-info-light)", 
              color: "var(--admin-info-dark)"
            }}>
              {order.payment_method_at_order_time === "cod" || order.payment_method_at_order_time === "cash_on_delivery" ? (
                <div>
                  <p className="font-semibold mb-1">Commission to be collected</p>
                  <p className="text-xs mb-2">Legacy order: vendor owes commission to admin.</p>
                  <p className="font-medium">
                    Expected amount: <span className="text-red-600">{formatCurrency(order.commission_amount || 0)}</span>
                  </p>
                </div>
              ) : (
                <div>
                  <p className="font-semibold mb-1">Vendor payable</p>
                  <p className="text-xs mb-2">Vendor payable: admin pays this amount to vendor (Razorpay order).</p>
                  <p className="font-medium">
                    Expected settlement amount: <span className="text-green-600">{formatCurrency(order.vendor_payable || 0)}</span>
                  </p>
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
