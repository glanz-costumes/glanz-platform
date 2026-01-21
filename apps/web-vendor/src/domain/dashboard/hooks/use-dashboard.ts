/**
 * Dashboard Domain Hook
 * Business logic for dashboard data
 */

import { useState, useCallback } from "react";
import { toast } from "sonner";
import { DashboardService } from "../service";
import type { DashboardStats } from "../types";

interface UseDashboardReturn {
    stats: DashboardStats | null;
    loading: boolean;
    error: string | null;
    fetchStats: () => Promise<void>;
}

/**
 * Custom hook for dashboard
 */
export function useDashboard(): UseDashboardReturn {
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchStats = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await DashboardService.fetchDashboardStats();
            setStats(data);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to fetch dashboard stats";
            setError(message);
            toast.error(message);
        } finally {
            setLoading(false);
        }
    }, []);

    return {
        stats,
        loading,
        error,
        fetchStats,
    };
}
