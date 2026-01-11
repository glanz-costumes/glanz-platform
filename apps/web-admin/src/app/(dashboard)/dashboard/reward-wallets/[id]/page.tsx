/**
 * Reward Wallet Detail Page
 * View wallet details, transactions, and make adjustments
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";

interface Transaction {
  id: string;
  type: string;
  points: number;
  reason: string;
  reference_id: string | null;
  created_at: string;
  expiry_at: string | null;
  order: {
    id: string;
    order_number: string;
    total_amount: number;
  } | null;
}

interface Wallet {
  id: string;
  user_id: string;
  status: string;
  balance: number;
  available_points: number;
  user: {
    id: string;
    full_name: string;
    email: string;
    phone: string | null;
  };
}

export default function WalletDetailPage() {
  const params = useParams();
  const walletId = params.id as string;

  const [wallet, setWallet] = React.useState<Wallet | null>(null);
  const [transactions, setTransactions] = React.useState<Transaction[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [showAdjustModal, setShowAdjustModal] = React.useState(false);
  const [adjustPoints, setAdjustPoints] = React.useState("");
  const [adjustReason, setAdjustReason] = React.useState("ADMIN_CREDIT");
  const [adjustNotes, setAdjustNotes] = React.useState("");

  React.useEffect(() => {
    fetchWallet();
  }, [walletId]);

  const getAuthToken = async () => {
    const supabase = createBrowserClient();
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token;
  };

  const fetchWallet = async () => {
    try {
      setLoading(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      const response = await fetch(`/api/reward-wallets/${walletId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch wallet");
      }

      const data = await response.json();
      setWallet(data.wallet);
      setTransactions(data.transactions || []);
    } catch (err: any) {
      toast.error("Failed to load wallet", { description: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleAdjust = async () => {
    if (!adjustPoints || parseFloat(adjustPoints) === 0) {
      toast.error("Please enter a valid points amount");
      return;
    }

    try {
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      const response = await fetch(`/api/reward-wallets/${walletId}/adjust`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          points: parseFloat(adjustPoints),
          reason: adjustReason,
          notes: adjustNotes,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to adjust points");
      }

      toast.success("Points adjusted successfully");
      setShowAdjustModal(false);
      setAdjustPoints("");
      setAdjustNotes("");
      fetchWallet();
    } catch (err: any) {
      toast.error("Failed to adjust points", { description: err.message });
    }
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

  const getTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      EARN: "text-green-600",
      REDEEM: "text-blue-600",
      REVERSAL: "text-red-600",
      EXPIRY: "text-gray-600",
      ADMIN_ADJUSTMENT: "text-purple-600",
    };
    return colors[type] || "text-gray-600";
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
            Loading wallet...
          </p>
        </div>
      </div>
    );
  }

  if (!wallet) {
    return (
      <div className="text-center py-12">
        <p style={{ color: "var(--admin-error)" }}>Wallet not found</p>
        <Link href="/dashboard/reward-wallets" className="text-sm mt-2 inline-block" style={{ color: "var(--admin-secondary)" }}>
          Back to Wallets
        </Link>
      </div>
    );
  }

  return (
    <div>
      {/* Breadcrumb */}
      <div className="mb-6">
        <Link
          href="/dashboard/reward-wallets"
          className="text-sm flex items-center gap-1"
          style={{ color: "var(--admin-secondary)" }}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Wallets
        </Link>
      </div>

      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
            Reward Wallet
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--admin-text-muted)" }}>
            {wallet.user.full_name} ({wallet.user.email})
          </p>
        </div>
        <button
          onClick={() => setShowAdjustModal(true)}
          className="px-4 py-2 rounded-lg font-medium text-sm text-white"
          style={{ background: "var(--admin-secondary)" }}
        >
          Adjust Points
        </button>
      </div>

      {/* Wallet Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="rounded-xl p-6" style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}>
          <div className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Total Balance</div>
          <div className="text-2xl font-bold mt-2" style={{ color: "var(--admin-text)" }}>
            {wallet.balance.toFixed(2)} pts
          </div>
        </div>
        <div className="rounded-xl p-6" style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}>
          <div className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Available Points</div>
          <div className="text-2xl font-bold mt-2" style={{ color: "var(--admin-text)" }}>
            {wallet.available_points.toFixed(2)} pts
          </div>
        </div>
        <div className="rounded-xl p-6" style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}>
          <div className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Status</div>
          <div className="mt-2">
            <span
              className={`px-3 py-1 rounded-full text-sm font-medium ${
                wallet.status === "active" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
              }`}
            >
              {wallet.status === "active" ? "Active" : "Blocked"}
            </span>
          </div>
        </div>
      </div>

      {/* Transactions */}
      <div className="rounded-xl overflow-hidden" style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}>
        <div className="p-6 border-b" style={{ borderColor: "var(--admin-border)" }}>
          <h2 className="text-lg font-semibold" style={{ color: "var(--admin-text)" }}>
            Transaction History
          </h2>
        </div>
        <table className="w-full">
          <thead style={{ background: "var(--admin-bg)" }}>
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                Date
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                Type
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                Points
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                Reason
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                Reference
              </th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: "var(--admin-border)" }}>
            {transactions.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-sm" style={{ color: "var(--admin-text-muted)" }}>
                  No transactions found.
                </td>
              </tr>
            ) : (
              transactions.map((tx) => (
                <tr key={tx.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm" style={{ color: "var(--admin-text)" }}>
                    {formatDate(tx.created_at)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`text-sm font-medium ${getTypeColor(tx.type)}`}>
                      {tx.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium" style={{ color: tx.points > 0 ? "var(--admin-success)" : "var(--admin-error)" }}>
                    {tx.points > 0 ? "+" : ""}{tx.points.toFixed(2)} pts
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm" style={{ color: "var(--admin-text)" }}>
                    {tx.reason.replace(/_/g, " ")}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm" style={{ color: "var(--admin-text)" }}>
                    {tx.order ? (
                      <Link href={`/dashboard/orders/${tx.order.id}`} style={{ color: "var(--admin-secondary)" }}>
                        {tx.order.order_number}
                      </Link>
                    ) : (
                      tx.reference_id || "-"
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Adjust Modal */}
      {showAdjustModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowAdjustModal(false)} />
          <div
            className="relative w-full max-w-md mx-4 p-6 rounded-xl"
            style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow-lg)" }}
          >
            <h3 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
              Adjust Points
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                  Points Amount <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={adjustPoints}
                  onChange={(e) => setAdjustPoints(e.target.value)}
                  placeholder="Enter positive or negative amount"
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                />
                <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                  Positive = Credit, Negative = Debit
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                  Reason <span className="text-red-500">*</span>
                </label>
                <select
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                >
                  <option value="ADMIN_CREDIT">Admin Credit</option>
                  <option value="ADMIN_DEBIT">Admin Debit</option>
                  <option value="FRAUD_CORRECTION">Fraud Correction</option>
                  <option value="GOODWILL_GESTURE">Goodwill Gesture</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                  Notes (Optional)
                </label>
                <textarea
                  value={adjustNotes}
                  onChange={(e) => setAdjustNotes(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                  placeholder="Additional notes about this adjustment..."
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowAdjustModal(false)}
                className="flex-1 px-4 py-2.5 rounded-lg font-medium"
                style={{ background: "var(--admin-bg)", color: "var(--admin-text)", border: "1px solid var(--admin-border)" }}
              >
                Cancel
              </button>
              <button
                onClick={handleAdjust}
                className="flex-1 px-4 py-2.5 rounded-lg font-medium text-white"
                style={{ background: "var(--admin-secondary)" }}
              >
                Adjust Points
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
