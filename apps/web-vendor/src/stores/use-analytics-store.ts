/**
 * Vendor Analytics Store - Zustand-based analytics state management
 * Thin layer that delegates business logic to AnalyticsService
 */

import { create } from "zustand";
import { toast } from "./use-toast-store";
import { AnalyticsService } from "@/modules/analytics/service";
import type { AnalyticsData, AnalyticsPeriod } from "@/modules/analytics/types";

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
            const currentPeriod = period ?? get().period;
            const currentDateRange = dateRange ?? get().dateRange;

            const analytics = await AnalyticsService.fetchAnalytics({
                period: currentPeriod,
                startDate: currentDateRange.start || undefined,
                endDate: currentDateRange.end || undefined,
            });

            set({
                analytics,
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

// Re-export types for backward compatibility
export type {
    AnalyticsData,
    AnalyticsPeriod,
    SalesSummary,
    RevenueTrendData,
    ProductPerformanceData,
    StatusBreakdownData,
} from "@/modules/analytics/types";
