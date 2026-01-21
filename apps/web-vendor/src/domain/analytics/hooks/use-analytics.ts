/**
 * Analytics Domain Hook
 * Business logic for fetching analytics data
 */

import { useState, useCallback } from "react";
import { toast } from "sonner";
import { AnalyticsService } from "../service";
import type { AnalyticsData, AnalyticsPeriod, AnalyticsFilters } from "../types";

interface UseAnalyticsReturn {
    analytics: AnalyticsData | null;
    loading: boolean;
    error: string | null;
    period: AnalyticsPeriod;
    dateRange: { start: string | null; end: string | null };
    fetchAnalytics: (filters?: AnalyticsFilters) => Promise<void>;
    setPeriod: (period: AnalyticsPeriod) => void;
    setDateRange: (start: string, end: string) => void;
}

/**
 * Custom hook for analytics
 */
export function useAnalytics(): UseAnalyticsReturn {
    const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [period, setPeriodState] = useState<AnalyticsPeriod>("month");
    const [dateRange, setDateRangeState] = useState<{ start: string | null; end: string | null }>({
        start: null,
        end: null,
    });

    const fetchAnalytics = useCallback(async (filters?: AnalyticsFilters) => {
        try {
            setLoading(true);
            setError(null);
            
            const currentFilters: AnalyticsFilters = filters || {
                period: period,
                startDate: dateRange.start || undefined,
                endDate: dateRange.end || undefined,
            };

            const data = await AnalyticsService.fetchAnalytics(currentFilters);
            setAnalytics(data);
            
            if (filters?.period) {
                setPeriodState(filters.period);
            }
            if (filters?.startDate && filters?.endDate) {
                setDateRangeState({ start: filters.startDate, end: filters.endDate });
            }
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to fetch analytics";
            setError(message);
            toast.error(message);
        } finally {
            setLoading(false);
        }
    }, [period, dateRange]);

    const setPeriod = useCallback((newPeriod: AnalyticsPeriod) => {
        setPeriodState(newPeriod);
        fetchAnalytics({ period: newPeriod });
    }, [fetchAnalytics]);

    const setDateRange = useCallback((start: string, end: string) => {
        setDateRangeState({ start, end });
        setPeriodState("custom");
        fetchAnalytics({ period: "custom", startDate: start, endDate: end });
    }, [fetchAnalytics]);

    return {
        analytics,
        loading,
        error,
        period,
        dateRange,
        fetchAnalytics,
        setPeriod,
        setDateRange,
    };
}
