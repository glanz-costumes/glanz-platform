/**
 * Dashboard Layout - Protected admin routes
 */

"use client";

import * as React from "react";
import { AppShell } from "@glanz/ui";
import { RoleGuard } from "@glanz/ui";
import { UserRole } from "@glanz/contracts";
import { AdminSidebar } from "@/components/admin-sidebar";
import { AdminTopbar } from "@/components/admin-topbar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard
      allowedRoles={[UserRole.ADMIN]}
      redirectTo="/auth/signin"
      fallback={<div>Checking permissions...</div>}
    >
      <AppShell
        sidebar={<AdminSidebar />}
        topbar={<AdminTopbar />}
      >
        <div className="p-6">
          {children}
        </div>
      </AppShell>
    </RoleGuard>
  );
}

