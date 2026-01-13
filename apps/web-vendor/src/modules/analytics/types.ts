/**
 * Analytics Module - Type Definitions
 */

export type AnalyticsPeriod = "today" | "week" | "month" | "year" | "all" | "custom";

export interface SalesSummary {
    totalOrders: number;
    totalRevenue: number;
    averageOrderValue: number;
    ordersThisPeriod: number;
    revenueThisPeriod: number;
    ordersGrowth: number;
    revenueGrowth: number;
}

export interface RevenueTrendData {
    date: string;
    revenue: number;
    orders: number;
}

export interface ProductPerformanceData {
    product_id: string;
    product_name: string;
    totalOrders: number;
    totalRevenue: number;
    totalQuantity: number;
}

export interface StatusBreakdownData {
    status: string;
    count: number;
    revenue: number;
}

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

export interface AnalyticsFilters {
    period?: AnalyticsPeriod;
    startDate?: string;
    endDate?: string;
}
