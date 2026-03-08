/**
 * Dashboard Home Page
 * Professional dashboard with key stats and recent activity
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

// Enhanced Stats Card Component
function StatsCard({ 
  title, 
  value, 
  subtitle,
  icon,
  color = "primary",
  trend,
  trendValue
}: { 
  title: string; 
  value: string | number; 
  subtitle?: string;
  icon: React.ReactNode;
  color?: "primary" | "success" | "warning" | "info" | "danger";
  trend?: "up" | "down" | "neutral";
  trendValue?: string;
}) {
  const colors = {
    primary: { 
      bg: "linear-gradient(135deg, #e8eaf6 0%, #c5cae9 100%)", 
      icon: "var(--admin-secondary)",
      border: "var(--admin-secondary-light)"
    },
    success: { 
      bg: "linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)", 
      icon: "var(--admin-success)",
      border: "var(--admin-success-light)"
    },
    warning: { 
      bg: "linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)", 
      icon: "var(--admin-warning)",
      border: "var(--admin-warning-light)"
    },
    info: { 
      bg: "linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)", 
      icon: "var(--admin-info)",
      border: "var(--admin-info-light)"
    },
    danger: { 
      bg: "linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)", 
      icon: "var(--admin-error)",
      border: "var(--admin-error-light)"
    },
  };

  const trendColors = {
    up: "var(--admin-success)",
    down: "var(--admin-error)",
    neutral: "var(--admin-text-muted)"
  };

  return (
    <div 
      className="rounded-2xl p-6 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg group"
      style={{ 
        background: "var(--admin-bg-card)", 
        boxShadow: "var(--admin-shadow-md)",
        border: `1px solid ${colors[color].border}`,
      }}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <p className="text-sm font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>
            {title}
          </p>
          <div className="flex items-baseline gap-2">
            <p className="text-4xl font-bold tracking-tight" style={{ color: "var(--admin-text)" }}>
              {typeof value === 'number' ? value.toLocaleString() : value}
            </p>
            {trend && trendValue && (
              <div className="flex items-center gap-1">
                {trend === "up" ? (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke={trendColors.up}>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                ) : trend === "down" ? (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke={trendColors.down}>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17l5-5m0 0l-5-5m5 5H6" />
                  </svg>
                ) : null}
                <span className="text-xs font-medium" style={{ color: trendColors[trend] }}>
                  {trendValue}
                </span>
              </div>
            )}
          </div>
          {subtitle && (
            <p className="mt-2 text-sm" style={{ color: "var(--admin-text-muted)" }}>
              {subtitle}
            </p>
          )}
        </div>
        <div 
          className="p-4 rounded-xl transition-transform duration-300 group-hover:scale-110"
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

// Quick Action Card Component
function QuickActionCard({ 
  href, 
  title, 
  description, 
  icon, 
  primary = false 
}: { 
  href: string; 
  title: string; 
  description: string; 
  icon: React.ReactNode;
  primary?: boolean;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-4 p-5 rounded-xl transition-all duration-300 hover:scale-[1.02] hover:shadow-lg group"
      style={{ 
        background: primary ? "var(--admin-secondary)" : "var(--admin-bg-card)",
        border: primary ? "none" : "1px solid var(--admin-border)",
        boxShadow: primary ? "var(--admin-shadow-md)" : "var(--admin-shadow-sm)",
      }}
    >
      <div 
        className="p-3 rounded-lg transition-transform duration-300 group-hover:scale-110"
        style={{ 
          background: primary ? "rgba(255, 255, 255, 0.2)" : "var(--admin-secondary-light)",
          color: primary ? "#fff" : "var(--admin-secondary)"
        }}
      >
        {icon}
      </div>
      <div className="flex-1">
        <p className={`font-semibold ${primary ? 'text-white' : ''}`} style={primary ? {} : { color: "var(--admin-text)" }}>
          {title}
        </p>
        <p className={`text-xs mt-0.5 ${primary ? 'text-white/80' : ''}`} style={primary ? {} : { color: "var(--admin-text-muted)" }}>
          {description}
        </p>
      </div>
      <svg 
        className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1" 
        fill="none" 
        viewBox="0 0 24 24" 
        stroke={primary ? "#fff" : "var(--admin-text-muted)"}
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
      </svg>
    </Link>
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

        const vendors = (vendorsRes.data as { status: string }[]) || [];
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

  const getTimeGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-12 h-12 border-4 rounded-full animate-spin mx-auto mb-4" 
            style={{ borderColor: "var(--admin-border)", borderTopColor: "var(--admin-secondary)" }} 
          />
          <p style={{ color: "var(--admin-text-muted)" }}>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const activePercentage = stats.totalVendors > 0 
    ? Math.round((stats.activeVendors / stats.totalVendors) * 100) 
    : 0;

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold mb-2" style={{ color: "var(--admin-text)" }}>
              {getTimeGreeting()}! 👋
            </h1>
            <p className="text-lg" style={{ color: "var(--admin-text-muted)" }}>
              Welcome to Glanz Platform Control Center
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="px-4 py-2 rounded-lg" style={{ background: "var(--admin-secondary-light)" }}>
              <p className="text-xs font-medium" style={{ color: "var(--admin-text-muted)" }}>Last updated</p>
              <p className="text-sm font-semibold" style={{ color: "var(--admin-secondary)" }}>
                {new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Total Vendors"
          value={stats.totalVendors}
          subtitle={`${activePercentage}% active`}
          color="primary"
          trend="up"
          trendValue="+12%"
          icon={
            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          }
        />
        <StatsCard
          title="Active Vendors"
          value={stats.activeVendors}
          subtitle="Currently operating"
          color="success"
          trend="up"
          trendValue="+5%"
          icon={
            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
        <StatsCard
          title="Total Products"
          value={stats.totalProducts}
          subtitle="Active listings"
          color="info"
          trend="up"
          trendValue="+8%"
          icon={
            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          }
        />
        <StatsCard
          title="Total Orders"
          value={stats.totalOrders}
          subtitle="All time orders"
          color="info"
          trend="up"
          trendValue="+15%"
          icon={
            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          }
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Vendors - Enhanced */}
        <div className="lg:col-span-2">
          <div 
            className="rounded-2xl p-6"
            style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow-md)", border: "1px solid var(--admin-border)" }}
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold" style={{ color: "var(--admin-text)" }}>
                  Recent Vendors
                </h2>
                <p className="text-sm mt-1" style={{ color: "var(--admin-text-muted)" }}>
                  Latest vendor registrations
                </p>
              </div>
              <Link 
                href="/dashboard/vendors"
                className="px-4 py-2 rounded-lg font-medium text-sm transition-all hover:scale-105"
                style={{ 
                  background: "var(--admin-secondary-light)", 
                  color: "var(--admin-secondary)" 
                }}
              >
                View All →
              </Link>
            </div>

            {recentVendors.length > 0 ? (
              <div className="space-y-3">
                {recentVendors.map((vendor, index) => (
                  <Link
                    key={vendor.id}
                    href={`/dashboard/vendors/${vendor.id}`}
                    className="flex items-center justify-between p-4 rounded-xl transition-all duration-300 hover:scale-[1.02] hover:shadow-md group"
                    style={{ 
                      background: "var(--admin-bg)",
                      border: "1px solid var(--admin-border)"
                    }}
                  >
                    <div className="flex items-center gap-4 flex-1">
                      <div 
                        className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg"
                        style={{ 
                          background: "var(--admin-secondary-light)",
                          color: "var(--admin-secondary)"
                        }}
                      >
                        {vendor.store_name.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold truncate group-hover:text-[var(--admin-secondary)] transition-colors" style={{ color: "var(--admin-text)" }}>
                          {vendor.store_name}
                        </p>
                        <p className="text-sm truncate" style={{ color: "var(--admin-text-muted)" }}>
                          {vendor.business_name}
                        </p>
                        <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                          {formatDate(vendor.created_at)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span 
                        className="px-3 py-1.5 rounded-full text-xs font-semibold"
                        style={{ 
                          background: vendor.status === "active" 
                            ? "var(--admin-success-light)" 
                            : vendor.status === "suspended"
                            ? "var(--admin-error-light)"
                            : "var(--admin-warning-light)",
                          color: vendor.status === "active" 
                            ? "var(--admin-success-dark)" 
                            : vendor.status === "suspended"
                            ? "var(--admin-error-dark)"
                            : "var(--admin-warning-dark)"
                        }}
                      >
                        {vendor.status}
                      </span>
                      <svg 
                        className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1" 
                        fill="none" 
                        viewBox="0 0 24 24" 
                        stroke="var(--admin-text-muted)"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <svg className="w-16 h-16 mx-auto mb-4 opacity-50" fill="none" viewBox="0 0 24 24" stroke="var(--admin-text-muted)">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
                <p className="text-lg font-medium" style={{ color: "var(--admin-text-muted)" }}>
                  No vendors yet
                </p>
                <p className="text-sm mt-1" style={{ color: "var(--admin-text-muted)" }}>
                  New vendor registrations will appear here
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions - Enhanced */}
        <div>
          <div 
            className="rounded-2xl p-6"
            style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow-md)", border: "1px solid var(--admin-border)" }}
          >
            <h2 className="text-xl font-bold mb-6" style={{ color: "var(--admin-text)" }}>
              Quick Actions
            </h2>
            <div className="space-y-3">
              <QuickActionCard
                href="/dashboard/vendors/new"
                title="Add New Vendor"
                description="Create a new vendor account"
                primary={true}
                icon={
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                }
              />
              
              <QuickActionCard
                href="/dashboard/orders/new"
                title="Create Order"
                description="Manually create a new order"
                icon={
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                }
              />
              
              <QuickActionCard
                href="/dashboard/vendors"
                title="Manage Vendors"
                description="View and manage all vendors"
                icon={
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                }
              />
              
              <QuickActionCard
                href="/dashboard/orders"
                title="View Orders"
                description="Manage all orders"
                icon={
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                }
              />
              
              <QuickActionCard
                href="/dashboard/categories"
                title="Manage Categories"
                description="Product categories"
                icon={
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                  </svg>
                }
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
