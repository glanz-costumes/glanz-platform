/**
 * Vendor Analytics Store - Zustand-based analytics state management
 */

import { create } from "zustand";
import { createBrowserClient } from "@glanz/supabase-client";
import { toast } from "./use-toast-store";

// Period type
export type AnalyticsPeriod = "today" | "week" | "month" | "year" | "all" | "custom";

// Sales summary interface
export interface SalesSummary {
    totalOrders: number;
    totalRevenue: number;
    averageOrderValue: number;
    ordersThisPeriod: number;
    revenueThisPeriod: number;
    ordersGrowth: number;
    revenueGrowth: number;
}

// Revenue trend data point
export interface RevenueTrendData {
    date: string;
    revenue: number;
    orders: number;
}

// Product performance data
export interface ProductPerformanceData {
    product_id: string;
    product_name: string;
    totalOrders: number;
    totalRevenue: number;
    totalQuantity: number;
}

// Status breakdown data
export interface StatusBreakdownData {
    status: string;
    count: number;
    revenue: number;
}

// Full analytics data
export interface AnalyticsData {
    salesSummary: SalesSummary;
    revenueTrends: RevenueTrendData[];
    productPerformance: ProductPerformanceData[];
    statusBreakdown: StatusBreakdownData[];
    period: {
        start: string;
        end: string;
    };
}

// Store state interface
interface AnalyticsState {
    // Data
    analytics: AnalyticsData | null;
    loading: boolean;
    error: string | null;

    // Period settings
    period: AnalyticsPeriod;
    dateRange: {
        start: string | null;
        end: string | null;
    };

    // Actions
    fetchAnalytics: (period?: AnalyticsPeriod, dateRange?: { start: string; end: string }) => Promise<void>;
    setPeriod: (period: AnalyticsPeriod) => void;
    setDateRange: (start: string, end: string) => void;
    clearError: () => void;
    reset: () => void;
}

export const useAnalyticsStore = create<AnalyticsState>((set, get) => ({
    analytics: null,
    loading: false,
    error: null,
    period: "month",
    dateRange: {
        start: null,
        end: null,
    },

    fetchAnalytics: async (period?: AnalyticsPeriod, dateRange?: { start: string; end: string }) => {
        set({ loading: true, error: null });

        try {
            const supabase = createBrowserClient();
            const {
                data: { session },
            } = await supabase.auth.getSession();

            if (!session?.access_token) {
                throw new Error("Session expired");
            }

            const currentPeriod = period ?? get().period;
            const currentDateRange = dateRange ?? get().dateRange;

            // Build query params
            const params = new URLSearchParams();
            params.set("period", currentPeriod);

            if (currentPeriod === "custom" && currentDateRange.start && currentDateRange.end) {
                params.set("start_date", currentDateRange.start);
                params.set("end_date", currentDateRange.end);
            }

            const response = await fetch(`/api/analytics?${params.toString()}`, {
                headers: {
                    Authorization: `Bearer ${session.access_token}`,
                },
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Failed to fetch analytics");
            }

            set({
                analytics: result,
                period: currentPeriod,
                dateRange: dateRange ?? get().dateRange,
            });
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            set({ error: message });
            toast.error(`Failed to load analytics: ${message}`);
        } finally {
            set({ loading: false });
        }
    },

    setPeriod: (period: AnalyticsPeriod) => {
        set({ period });
        get().fetchAnalytics(period);
    },

    setDateRange: (start: string, end: string) => {
        set({
            period: "custom",
            dateRange: { start, end },
        });
        get().fetchAnalytics("custom", { start, end });
    },

    clearError: () => set({ error: null }),

    reset: () =>
        set({
            analytics: null,
            loading: false,
            error: null,
            period: "month",
            dateRange: { start: null, end: null },
        }),
}));
