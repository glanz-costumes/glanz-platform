/**
 * Reward Wallets List Page
 * View all customer wallets with balances
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";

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
  created_at: string;
}

export default function RewardWalletsPage() {
  const [wallets, setWallets] = React.useState<Wallet[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);

  React.useEffect(() => {
    fetchWallets();
  }, [page]);

  const getAuthToken = async () => {
    const supabase = createBrowserClient();
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token;
  };

  const fetchWallets = async () => {
    try {
      setLoading(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      const response = await fetch(`/api/reward-wallets?page=${page}&limit=50`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch wallets");
      }

      const data = await response.json();
      setWallets(data.wallets || []);
      setTotalPages(data.pagination?.total_pages || 1);
    } catch (err: any) {
      toast.error("Failed to load wallets", { description: err.message });
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);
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
            Loading wallets...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
          Reward Wallets
        </h1>
        <p style={{ color: "var(--admin-text-muted)" }}>
          View all customer reward wallets and balances
        </p>
      </div>

      {/* Wallets List */}
      <div className="rounded-xl overflow-hidden" style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}>
        <table className="w-full">
          <thead style={{ background: "var(--admin-bg)" }}>
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                Customer
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                Balance
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                Available Points
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                Status
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: "var(--admin-border)" }}>
            {wallets.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-sm" style={{ color: "var(--admin-text-muted)" }}>
                  No wallets found.
                </td>
              </tr>
            ) : (
              wallets.map((wallet) => (
                <tr key={wallet.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="font-medium" style={{ color: "var(--admin-text)" }}>
                      {wallet.user.full_name}
                    </div>
                    <div className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                      {wallet.user.email}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-semibold" style={{ color: "var(--admin-text)" }}>
                      {wallet.balance.toFixed(2)} pts
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm" style={{ color: "var(--admin-text)" }}>
                      {wallet.available_points.toFixed(2)} pts
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        wallet.status === "active" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                      }`}
                    >
                      {wallet.status === "active" ? "Active" : "Blocked"}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <Link
                      href={`/dashboard/reward-wallets/${wallet.id}`}
                      style={{ color: "var(--admin-secondary)" }}
                    >
                      View Details →
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 rounded-lg font-medium disabled:opacity-50"
            style={{ background: "var(--admin-bg)", color: "var(--admin-text)", border: "1px solid var(--admin-border)" }}
          >
            Previous
          </button>
          <span className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-4 py-2 rounded-lg font-medium disabled:opacity-50"
            style={{ background: "var(--admin-bg)", color: "var(--admin-text)", border: "1px solid var(--admin-border)" }}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
