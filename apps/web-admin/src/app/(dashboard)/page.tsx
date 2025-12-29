/**
 * Admin Dashboard - Home page
 */

import * as React from "react";
import { StatCard } from "@glanz/ui";
import { Store, Users, FileText, DollarSign } from "lucide-react";
// Dashboard stats will be fetched from Supabase

export default function DashboardPage() {

  // Fetch stats (placeholder - will be implemented with real queries)
  const stats = [
    {
      title: "Total Vendors",
      value: "0",
      description: "Active vendors",
      icon: Store,
      variant: "default" as const,
    },
    {
      title: "Total Users",
      value: "0",
      description: "Registered customers",
      icon: Users,
      variant: "default" as const,
    },
    {
      title: "Total Orders",
      value: "0",
      description: "All time orders",
      icon: FileText,
      variant: "default" as const,
    },
    {
      title: "Total Revenue",
      value: "₹0",
      description: "Platform revenue",
      icon: DollarSign,
      variant: "success" as const,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-2">Platform overview and statistics</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, index) => (
          <StatCard key={index} {...stat} />
        ))}
      </div>
    </div>
  );
}

