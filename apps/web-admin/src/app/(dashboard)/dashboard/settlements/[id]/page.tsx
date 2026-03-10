/**
 * Settlement Detail Page
 * View settlement details, orders, and update settlement status
 */

"use client";

import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";

interface Order {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  commission_amount: number;
  vendor_payable: number;
  payment_method_at_order_time: string | null;
  plan_at_order_time: string | null;
  created_at: string;
  customer: {
    id: string;
    full_name: string;
    email: string;
  };
}

interface Settlement {
  id: string;
  vendor_id: string;
  settlement_period_start: string;
  settlement_period_end: string;
  total_orders: number;
  total_order_amount: number;
  total_commission: number;
  total_refunds: number;
  net_settlement_amount: number;
  settlement_status: string;
  settlement_date: string | null;
  payout_reference: string | null;
  payment_method: string | null;
  notes: string | null;
  created_at: string;
  vendor: {
    id: string;
    store_name: string;
    business_name: string | null;
    email: string;
    phone: string | null;
    bank_account_number: string | null;
    bank_ifsc_code: string | null;
    bank_account_holder_name: string | null;
    bank_name: string | null;
    bank_upi: string | null;
  };
  processed_by_user?: {
    id: string;
    full_name: string | null;
    email: string;
  } | null;
  orders: Order[];
}

// Status badge
function StatusBadge({ status }: { status: string }) {
  const statusColors: Record<string, { bg: string; color: string }> = {
    pending: { bg: "var(--admin-warning-light)", color: "var(--admin-warning-dark)" },
    processing: { bg: "var(--admin-info-light)", color: "var(--admin-info-dark)" },
    completed: { bg: "var(--admin-success-light)", color: "var(--admin-success-dark)" },
    failed: { bg: "var(--admin-error-light)", color: "var(--admin-error-dark)" },
    cancelled: { bg: "var(--admin-error-light)", color: "var(--admin-error-dark)" },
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

// Format currency
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

// Format date
function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function SettlementDetailPage() {
  const router = useRouter();
  const params = useParams();
  const settlementId = params.id as string;

  const [settlement, setSettlement] = React.useState<Settlement | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [updating, setUpdating] = React.useState(false);
  const [markingPaid, setMarkingPaid] = React.useState(false);
  const [showUpdateModal, setShowUpdateModal] = React.useState(false);
  
  // Update form state
  const [settlementStatus, setSettlementStatus] = React.useState("");
  const [payoutReference, setPayoutReference] = React.useState("");
  const [paymentMethod, setPaymentMethod] = React.useState("");
  const [settlementDate, setSettlementDate] = React.useState("");
  const [notes, setNotes] = React.useState("");

  React.useEffect(() => {
    fetchSettlement();
  }, [settlementId]);

  const getAuthToken = async () => {
    const supabase = createBrowserClient();
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token;
  };

  const fetchSettlement = async () => {
    try {
      setLoading(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      const response = await fetch(`/api/settlements/${settlementId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to fetch settlement");
      }

      const data = await response.json();
      setSettlement(data.settlement);
      
      // Initialize form with current values
      if (data.settlement) {
        setSettlementStatus(data.settlement.settlement_status);
        setPayoutReference(data.settlement.payout_reference || "");
        setPaymentMethod(data.settlement.payment_method || "");
        setSettlementDate(data.settlement.settlement_date || "");
        setNotes(data.settlement.notes || "");
      }
    } catch (error: any) {
      console.error("Error fetching settlement:", error);
      toast.error(error.message || "Failed to fetch settlement");
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsPaid = async () => {
    try {
      setMarkingPaid(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }
      const today = new Date().toISOString().split("T")[0];
      const response = await fetch(`/api/settlements/${settlementId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          settlement_status: "completed",
          settlement_date: today,
        }),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to mark settlement as paid");
      }
      toast.success("Settlement marked as paid");
      setSettlementStatus("completed");
      setSettlementDate(today);
      fetchSettlement();
    } catch (error: any) {
      console.error("Error marking settlement as paid:", error);
      toast.error(error.message || "Failed to mark as paid");
    } finally {
      setMarkingPaid(false);
    }
  };

  const handleUpdate = async () => {
    try {
      setUpdating(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      const response = await fetch(`/api/settlements/${settlementId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          settlement_status: settlementStatus,
          payout_reference: payoutReference || null,
          payment_method: paymentMethod || null,
          settlement_date: settlementDate || null,
          notes: notes || null,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update settlement");
      }

      toast.success("Settlement updated successfully");
      setShowUpdateModal(false);
      fetchSettlement();
    } catch (error: any) {
      console.error("Error updating settlement:", error);
      toast.error(error.message || "Failed to update settlement");
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <p style={{ color: "var(--admin-text-muted)" }}>Loading settlement...</p>
        </div>
      </div>
    );
  }

  if (!settlement) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <p style={{ color: "var(--admin-text-muted)" }}>Settlement not found</p>
          <Link href="/dashboard/settlements" className="text-sm mt-4 inline-block" style={{ color: "var(--admin-secondary)" }}>
            ← Back to Settlements
          </Link>
        </div>
      </div>
    );
  }

  // Calculate COD vs Online payment breakdown
  const codOrders = settlement.orders.filter(
    (o) => o.payment_method_at_order_time === "cod" || o.payment_method_at_order_time === "cash_on_delivery"
  );
  const onlineOrders = settlement.orders.filter(
    (o) => o.payment_method_at_order_time !== "cod" && o.payment_method_at_order_time !== "cash_on_delivery"
  );

  const codCommission = codOrders.reduce((sum, o) => sum + (o.commission_amount || 0), 0);
  const onlinePayable = onlineOrders.reduce((sum, o) => sum + (o.vendor_payable || 0), 0);
  
  // Calculate net: If vendor owes more than admin owes, net is 0 (vendor debt)
  const vendorDebt = Math.max(0, codCommission - onlinePayable);
  const adminPayable = Math.max(0, onlinePayable - codCommission);

  return (
    <div className="p-6" style={{ color: "var(--admin-text)" }}>
      {/* Breadcrumb */}
      <div className="mb-6">
        <Link
          href="/dashboard/settlements"
          className="text-sm flex items-center gap-1"
          style={{ color: "var(--admin-secondary)" }}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Settlements
        </Link>
      </div>

      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold mb-2">
            Settlement - {formatDate(settlement.settlement_period_start)} to {formatDate(settlement.settlement_period_end)}
          </h1>
          <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
            Vendor: {settlement.vendor.store_name}
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <StatusBadge status={settlement.settlement_status} />
          {settlement.settlement_status === "pending" && (
            <button
              onClick={handleMarkAsPaid}
              disabled={markingPaid}
              className="px-4 py-2 rounded-lg font-medium text-sm disabled:opacity-60"
              style={{ background: "var(--admin-success-dark)", color: "white" }}
            >
              {markingPaid ? "Marking…" : "Mark as paid"}
            </button>
          )}
          <button
            onClick={() => setShowUpdateModal(true)}
            className="px-4 py-2 rounded-lg font-medium text-sm"
            style={{ background: "var(--admin-secondary)", color: "white" }}
          >
            Update Status
          </button>
        </div>
      </div>

      {/* Financial Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="p-4 rounded-lg border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}>
          <div className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Total Orders</div>
          <div className="text-2xl font-bold mt-1">{settlement.total_orders}</div>
        </div>
        <div className="p-4 rounded-lg border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}>
          <div className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Total Amount</div>
          <div className="text-2xl font-bold mt-1">{formatCurrency(settlement.total_order_amount)}</div>
        </div>
        <div className="p-4 rounded-lg border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}>
          <div className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Commission collected</div>
          <div className="text-2xl font-bold mt-1" style={{ color: "var(--admin-error)" }}>
            -{formatCurrency(settlement.total_commission)}
          </div>
        </div>
        <div className="p-4 rounded-lg border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}>
          <div className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Vendor payable (net)</div>
          <div className="text-2xl font-bold mt-1" style={{ color: "var(--admin-success)" }}>
            {formatCurrency(settlement.net_settlement_amount)}
          </div>
        </div>
      </div>

      {/* Payment Breakdown: Commission collected (admin keeps), Vendor payable (admin pays vendor). Razorpay only. */}
      <div className="mb-6 p-4 rounded-lg border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}>
        <h2 className="text-lg font-semibold mb-2">Settlement breakdown</h2>
        <p className="text-sm mb-4" style={{ color: "var(--admin-text-muted)" }}>
          All orders paid via Razorpay; settlement = admin pays vendor.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <div className="text-sm font-medium mb-2">Commission collected</div>
            <div className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
              Orders: {codOrders.length}
            </div>
            <div className="text-sm font-medium mt-1" style={{ color: "var(--admin-error)" }}>
              Commission: {formatCurrency(codCommission)}
            </div>
            <div className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
              Commission to be collected from vendor
            </div>
          </div>
          <div>
            <div className="text-sm font-medium mb-2">Vendor payable</div>
            <div className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
              Orders: {onlineOrders.length}
            </div>
            <div className="text-sm font-medium mt-1" style={{ color: "var(--admin-success)" }}>
              Vendor payable: {formatCurrency(onlinePayable)}
            </div>
            <div className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
              Settlement: admin pays this to vendor
            </div>
          </div>
        </div>
        
        {/* Net Calculation */}
        <div className="pt-4 border-t" style={{ borderColor: "var(--admin-border)" }}>
          {vendorDebt > 0 ? (
            <div className="p-3 rounded-lg" style={{ background: "var(--admin-error-light)" }}>
              <div className="text-sm font-medium mb-1" style={{ color: "var(--admin-error-dark)" }}>
                Commission to be collected
              </div>
              <div className="text-lg font-bold" style={{ color: "var(--admin-error-dark)" }}>
                {formatCurrency(vendorDebt)}
              </div>
              <div className="text-xs mt-1" style={{ color: "var(--admin-error-dark)" }}>
                Vendor owes this commission to admin
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-lg" style={{ background: "var(--admin-success-light)" }}>
              <div className="text-sm font-medium mb-1" style={{ color: "var(--admin-success-dark)" }}>
                Vendor payable
              </div>
              <div className="text-lg font-bold" style={{ color: "var(--admin-success-dark)" }}>
                {formatCurrency(adminPayable)}
              </div>
              <div className="text-xs mt-1" style={{ color: "var(--admin-success-dark)" }}>
                {adminPayable === 0 ? "Settlement balanced" : "Admin pays this amount to vendor"}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Settlement Details */}
      <div className="mb-6 p-4 rounded-lg border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}>
        <h2 className="text-lg font-semibold mb-4">Settlement Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="text-sm font-medium mb-1">Period</div>
            <div className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
              {formatDate(settlement.settlement_period_start)} - {formatDate(settlement.settlement_period_end)}
            </div>
          </div>
          <div>
            <div className="text-sm font-medium mb-1">Status</div>
            <StatusBadge status={settlement.settlement_status} />
          </div>
          {settlement.payout_reference && (
            <div>
              <div className="text-sm font-medium mb-1">Payout Reference</div>
              <div className="text-sm font-mono" style={{ color: "var(--admin-text-muted)" }}>
                {settlement.payout_reference}
              </div>
            </div>
          )}
          {settlement.payment_method && (
            <div>
              <div className="text-sm font-medium mb-1">Payment Method</div>
              <div className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                {settlement.payment_method.replace("_", " ").toUpperCase()}
              </div>
            </div>
          )}
          {settlement.settlement_date && (
            <div>
              <div className="text-sm font-medium mb-1">Settlement Date</div>
              <div className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                {formatDate(settlement.settlement_date)}
              </div>
            </div>
          )}
          {settlement.processed_by_user && (
            <div>
              <div className="text-sm font-medium mb-1">Processed By</div>
              <div className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                {settlement.processed_by_user.full_name || settlement.processed_by_user.email}
              </div>
            </div>
          )}
        </div>
        {settlement.notes && (
          <div className="mt-4">
            <div className="text-sm font-medium mb-1">Notes</div>
            <div className="text-sm p-3 rounded" style={{ background: "var(--admin-bg)", color: "var(--admin-text-muted)" }}>
              {settlement.notes}
            </div>
          </div>
        )}
      </div>

      {/* Vendor Bank Details */}
      {settlement.vendor.bank_account_number && (
        <div className="mb-6 p-4 rounded-lg border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}>
          <h2 className="text-lg font-semibold mb-4">Vendor Bank Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="text-sm font-medium mb-1">Account Holder</div>
              <div className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                {settlement.vendor.bank_account_holder_name}
              </div>
            </div>
            <div>
              <div className="text-sm font-medium mb-1">Bank Name</div>
              <div className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                {settlement.vendor.bank_name}
              </div>
            </div>
            <div>
              <div className="text-sm font-medium mb-1">Account Number</div>
              <div className="text-sm font-mono" style={{ color: "var(--admin-text-muted)" }}>
                ****{settlement.vendor.bank_account_number.slice(-4)}
              </div>
            </div>
            <div>
              <div className="text-sm font-medium mb-1">IFSC Code</div>
              <div className="text-sm font-mono" style={{ color: "var(--admin-text-muted)" }}>
                {settlement.vendor.bank_ifsc_code}
              </div>
            </div>
            {settlement.vendor.bank_upi && (
              <div>
                <div className="text-sm font-medium mb-1">UPI ID</div>
                <div className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                  {settlement.vendor.bank_upi}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Orders List */}
      <div className="p-4 rounded-lg border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}>
        <h2 className="text-lg font-semibold mb-4">Orders in Settlement ({settlement.orders.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead style={{ background: "var(--admin-bg-secondary)" }}>
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                  Order #
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                  Customer
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                  Payment Method
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                  Amount
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                  Commission
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                  Vendor Payable
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: "var(--admin-border)" }}>
              {settlement.orders.map((order) => {
                const isCOD = order.payment_method_at_order_time === "cod" || 
                             order.payment_method_at_order_time === "cash_on_delivery";
                return (
                  <tr key={order.id}>
                    <td className="px-4 py-2 text-sm font-medium">{order.order_number}</td>
                    <td className="px-4 py-2 text-sm">
                      <div>{order.customer.full_name}</div>
                      <div className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                        {order.customer.email}
                      </div>
                    </td>
                    <td className="px-4 py-2 text-sm">
                      <span className={`px-2 py-0.5 rounded text-xs ${isCOD ? 'bg-orange-100 text-orange-800' : 'bg-blue-100 text-blue-800'}`}>
                        {isCOD ? "COD" : "Online"}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-sm">{formatCurrency(order.total_amount)}</td>
                    <td className="px-4 py-2 text-sm" style={{ color: "var(--admin-error)" }}>
                      -{formatCurrency(order.commission_amount || 0)}
                    </td>
                    <td className="px-4 py-2 text-sm" style={{ color: isCOD ? "var(--admin-error)" : "var(--admin-success)" }}>
                      {isCOD ? (
                        <span className="text-xs">Vendor owes {formatCurrency(order.commission_amount || 0)}</span>
                      ) : (
                        formatCurrency(order.vendor_payable || 0)
                      )}
                    </td>
                    <td className="px-4 py-2">
                      <Link
                        href={`/dashboard/orders/${order.id}`}
                        className="text-sm font-medium"
                        style={{ color: "var(--admin-secondary)" }}
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Update Modal */}
      {showUpdateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full" style={{ background: "var(--admin-bg-card)" }}>
            <h2 className="text-xl font-bold mb-4">Update Settlement</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Status</label>
                <p className="text-xs mb-2" style={{ color: "var(--admin-text-muted)" }}>
                  Completed = payment made to vendor (paid).
                </p>
                <select
                  value={settlementStatus}
                  onChange={(e) => setSettlementStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border text-sm"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                >
                  <option value="pending">Pending</option>
                  <option value="processing">Processing</option>
                  <option value="completed">Completed (Paid)</option>
                  <option value="failed">Failed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Payout Reference</label>
                <input
                  type="text"
                  value={payoutReference}
                  onChange={(e) => setPayoutReference(e.target.value)}
                  placeholder="Transaction reference..."
                  className="w-full px-3 py-2 rounded-lg border text-sm"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border text-sm"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                >
                  <option value="">Select method</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="upi">UPI</option>
                  <option value="neft">NEFT</option>
                  <option value="rtgs">RTGS</option>
                  <option value="imps">IMPS</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Settlement Date</label>
                <input
                  type="date"
                  value={settlementDate}
                  onChange={(e) => setSettlementDate(e.target.value)}
                  onClick={(e) => e.currentTarget.showPicker()}
                  className="w-full px-3 py-2 rounded-lg border text-sm"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Notes</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  placeholder="Additional notes..."
                  className="w-full px-3 py-2 rounded-lg border text-sm"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowUpdateModal(false)}
                className="flex-1 px-4 py-2 rounded-lg text-sm font-medium"
                style={{ background: "var(--admin-bg-secondary)", color: "var(--admin-text)" }}
              >
                Cancel
              </button>
              <button
                onClick={handleUpdate}
                disabled={updating}
                className="flex-1 px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
                style={{ background: "var(--admin-secondary)", color: "white" }}
              >
                {updating ? "Updating..." : "Update"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
