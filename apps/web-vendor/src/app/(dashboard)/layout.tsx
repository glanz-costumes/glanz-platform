/**
 * Dashboard Layout
 * Responsive layout with mobile sidebar toggle
 */

"use client";

import * as React from "react";
import { Suspense } from "react";
import { VendorSidebar, MobileHeader } from "@/components/vendor-sidebar";
import { ProtectedRoute } from "@/components/protected-route";
import { QueryProvider } from "@/lib/query-client";
import DashboardLoading from "./loading";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const [sidebarOpen, setSidebarOpen] = React.useState(false);

    return (
        <ProtectedRoute>
            {/* QueryClientProvider at layout level - persists across navigation */}
            <QueryProvider>
                <div className="min-h-screen" style={{ background: "var(--admin-bg)" }}>
                    {/* Mobile Header */}
                    <MobileHeader onMenuClick={() => setSidebarOpen(true)} />

                    {/* Sidebar - persistent across navigation */}
                    <VendorSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

                    {/* Main Content with Suspense for better loading states */}
                    <main className="min-h-screen pt-14 lg:pt-0" style={{ marginLeft: "0" }}>
                        <div className="lg:ml-[var(--admin-sidebar-width)] min-h-screen">
                            <div className="mx-auto w-full max-w-[1600px] px-4 py-4 md:px-6 md:py-6">
                                <Suspense fallback={<DashboardLoading />}>
                                    {children}
                                </Suspense>
                            </div>
                        </div>
                    </main>
                </div>
                {/* React Query DevTools - only in development */}
                {process.env.NODE_ENV === "development" && <ReactQueryDevtools initialIsOpen={false} />}
            </QueryProvider>
        </ProtectedRoute>
    );
}
