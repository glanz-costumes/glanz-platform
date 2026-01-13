/**
 * Dashboard Module - Type Definitions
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
    recentOrders: any[]; // Will use OrderWithRelations from orders module
    topProducts: any[]; // Will use ProductPerformanceData from analytics module
}
