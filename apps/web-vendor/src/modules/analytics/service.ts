/**
 * Analytics Module - Business Logic Service
 * Handles all analytics-related business operations
 */

import { apiRequest } from "@/lib/api/client";
import type { AnalyticsData, AnalyticsFilters } from "./types";

const API_BASE = "/api/analytics";

/**
 * Analytics Service
 */
export class AnalyticsService {
    /**
     * Fetch analytics data
     */
    static async fetchAnalytics(filters: AnalyticsFilters = {}): Promise<AnalyticsData> {
        const params = new URLSearchParams();

        if (filters.period) {
            params.set("period", filters.period);
        }

        if (filters.period === "custom" && filters.startDate && filters.endDate) {
            params.set("start_date", filters.startDate);
            params.set("end_date", filters.endDate);
        }

        return apiRequest<AnalyticsData>(`${API_BASE}?${params.toString()}`);
    }
}
