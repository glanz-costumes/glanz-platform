/**
 * Dashboard Home Page
 * Shows key stats and recent activity
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { createBrowserClient } from "@glanz/supabase-client";

interface DashboardStats {
  totalVendors: number;
  activeVendors: number;
  suspendedVendors: number;
  totalProducts: number;
  totalOrders: number;
}

interface RecentVendor {
  id: string;
  store_name: string;
  business_name: string;
  status: string;
  created_at: string;
}

// Stats Card Component with Icon
function StatsCard({ 
  title, 
  value, 
  subtitle,
  icon,
  color = "primary" 
}: { 
  title: string; 
  value: string | number; 
  subtitle?: string;
  icon: React.ReactNode;
  color?: "primary" | "success" | "warning" | "info";
}) {
  const colors = {
    primary: { bg: "var(--admin-secondary-light)", icon: "var(--admin-secondary)" },
    success: { bg: "var(--admin-success-light)", icon: "var(--admin-success)" },
    warning: { bg: "var(--admin-warning-light)", icon: "var(--admin-warning)" },
    info: { bg: "var(--admin-info-light)", icon: "var(--admin-info)" },
  };

  return (
    <div 
      className="rounded-xl p-6"
      style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium" style={{ color: "var(--admin-text-muted)" }}>
            {title}
          </p>
          <p className="mt-2 text-3xl font-bold" style={{ color: "var(--admin-text)" }}>
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-sm" style={{ color: "var(--admin-text-muted)" }}>
              {subtitle}
            </p>
          )}
        </div>
        <div 
          className="p-3 rounded-xl"
          style={{ background: colors[color].bg }}
        >
          <div style={{ color: colors[color].icon }}>
            {icon}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = React.useState<DashboardStats>({
    totalVendors: 0,
    activeVendors: 0,
    suspendedVendors: 0,
    totalProducts: 0,
    totalOrders: 0,
  });
  const [recentVendors, setRecentVendors] = React.useState<RecentVendor[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    const startTime = performance.now();
    try {
      const supabase = createBrowserClient();
      
      // Use optimized stats function (single query instead of 4)
      const { data: statsData, error } = await supabase.rpc("get_dashboard_stats");

      if (error) {
        console.error("Dashboard stats error:", error);
        // Fallback to individual queries if function fails
        const [vendorsRes, productsRes, ordersRes, recentRes] = await Promise.all([
          supabase.from("vendors").select("id, status", { count: "exact" }),
          supabase.from("products").select("id", { count: "exact" }),
          supabase.from("orders").select("id", { count: "exact" }),
          supabase.from("vendors").select("id, store_name, business_name, status, created_at")
            .order("created_at", { ascending: false })
            .limit(5),
        ]);

        const vendors = vendorsRes.data || [];
        setStats({
          totalVendors: vendorsRes.count || 0,
          activeVendors: vendors.filter(v => v.status === "active").length,
          suspendedVendors: vendors.filter(v => v.status === "suspended").length,
          totalProducts: productsRes.count || 0,
          totalOrders: ordersRes.count || 0,
        });
        setRecentVendors(recentRes.data || []);
      } else if (statsData) {
        // Use optimized stats from function
        setStats({
          totalVendors: statsData.totalVendors || 0,
          activeVendors: statsData.activeVendors || 0,
          suspendedVendors: statsData.suspendedVendors || 0,
          totalProducts: statsData.totalProducts || 0,
          totalOrders: statsData.totalOrders || 0,
        });
        setRecentVendors(statsData.recentVendors || []);
      }

      const endTime = performance.now();
      console.log(`[Dashboard] Loaded in ${(endTime - startTime).toFixed(2)}ms`);
    } catch (error) {
      console.error("Dashboard fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 rounded-full animate-spin" 
          style={{ borderColor: "var(--admin-border)", borderTopColor: "var(--admin-secondary)" }} 
        />
      </div>
    );
  }

  return (
    <div>
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
          Dashboard
        </h1>
        <p style={{ color: "var(--admin-text-muted)" }}>
          Welcome to Glanz Platform Control
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatsCard
          title="Total Vendors"
          value={stats.totalVendors}
          subtitle={`${stats.activeVendors} active`}
          color="primary"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          }
        />
        <StatsCard
          title="Total Products"
          value={stats.totalProducts}
          subtitle="Active listings"
          color="success"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          }
        />
        <StatsCard
          title="Total Orders"
          value={stats.totalOrders}
          subtitle="All time"
          color="info"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          }
        />
        <StatsCard
          title="Suspended"
          value={stats.suspendedVendors}
          subtitle="Vendors blocked"
          color="warning"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          }
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Vendors */}
        <div 
          className="rounded-xl p-6"
          style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold" style={{ color: "var(--admin-text)" }}>
              Recent Vendors
            </h2>
            <Link 
              href="/dashboard/vendors"
              className="text-sm font-medium"
              style={{ color: "var(--admin-secondary)" }}
            >
              View All →
            </Link>
          </div>

          {recentVendors.length > 0 ? (
            <div className="space-y-3">
              {recentVendors.map((vendor) => (
                <div 
                  key={vendor.id}
                  className="flex items-center justify-between py-3"
                  style={{ borderBottom: "1px solid var(--admin-border)" }}
                >
                  <div>
                    <p className="font-medium" style={{ color: "var(--admin-text)" }}>
                      {vendor.store_name}
                    </p>
                    <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                      {vendor.business_name}
                    </p>
                  </div>
                  <div className="text-right">
                    <span 
                      className="px-2 py-1 rounded-full text-xs font-medium"
                      style={{ 
                        background: vendor.status === "active" ? "var(--admin-success-light)" : "var(--admin-error-light)",
                        color: vendor.status === "active" ? "var(--admin-success-dark)" : "var(--admin-error-dark)"
                      }}
                    >
                      {vendor.status}
                    </span>
                    <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                      {formatDate(vendor.created_at)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center py-8" style={{ color: "var(--admin-text-muted)" }}>
              No vendors yet
            </p>
          )}
        </div>

        {/* Quick Actions */}
        <div 
          className="rounded-xl p-6"
          style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}
        >
          <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
            Quick Actions
          </h2>
          <div className="space-y-3">
            <Link
              href="/dashboard/vendors/new"
              className="flex items-center gap-3 p-4 rounded-lg transition-all hover:scale-[1.02]"
              style={{ background: "var(--admin-secondary)", color: "#fff" }}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              <div>
                <p className="font-medium">Add New Vendor</p>
                <p className="text-xs opacity-80">Create a new vendor account</p>
              </div>
            </Link>
            
            <Link
              href="/dashboard/vendors"
              className="flex items-center gap-3 p-4 rounded-lg transition-all hover:scale-[1.02]"
              style={{ background: "var(--admin-bg)", border: "1px solid var(--admin-border)" }}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="var(--admin-text)">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
              <div>
                <p className="font-medium" style={{ color: "var(--admin-text)" }}>Manage Vendors</p>
                <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>View and manage all vendors</p>
              </div>
            </Link>
            
            <Link
              href="/dashboard/categories"
              className="flex items-center gap-3 p-4 rounded-lg transition-all hover:scale-[1.02]"
              style={{ background: "var(--admin-bg)", border: "1px solid var(--admin-border)" }}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="var(--admin-text)">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
              </svg>
              <div>
                <p className="font-medium" style={{ color: "var(--admin-text)" }}>Manage Categories</p>
                <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>Product categories</p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
