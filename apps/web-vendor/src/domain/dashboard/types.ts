/**
 * Dashboard Domain - Type Definitions
 */

export interface DashboardStats {
    totalProducts: number;
    activeProducts: number;
    totalOrders: number;
    pendingOrders: number;
    totalRevenue: number;
    monthlyRevenue: number;
    lowStockProducts: number;
}

export interface DashboardData {
    stats: DashboardStats;
    recentOrders: unknown[];
    topProducts: unknown[];
}
