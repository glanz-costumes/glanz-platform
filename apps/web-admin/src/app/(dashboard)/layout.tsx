/**
 * Dashboard Layout
 * Responsive layout with mobile sidebar toggle
 */

"use client";

import * as React from "react";
import { AdminSidebar, MobileHeader } from "@/components/admin-sidebar";
import { ProtectedRoute } from "@/components/protected-route";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  return (
    <ProtectedRoute>
      <div className="min-h-screen" style={{ background: "var(--admin-bg)" }}>
        {/* Mobile Header */}
        <MobileHeader onMenuClick={() => setSidebarOpen(true)} />
        
        {/* Sidebar */}
        <AdminSidebar 
          isOpen={sidebarOpen} 
          onClose={() => setSidebarOpen(false)} 
        />
        
        {/* Main Content */}
        <main 
          className="min-h-screen pt-14 lg:pt-0"
          style={{ marginLeft: "0" }}
        >
          <div 
            className="lg:ml-[var(--admin-sidebar-width)] min-h-screen"
          >
            <div className="p-4 md:p-6">
              {children}
            </div>
          </div>
        </main>
      </div>
    </ProtectedRoute>
  );
}
