/**
 * Status Chart Component
 * Pie/Donut chart showing order status breakdown
 */

"use client";

import * as React from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import type { StatusBreakdownData } from "@/stores/use-analytics-store";

interface StatusChartProps {
    data: StatusBreakdownData[];
}

// Status colors matching order-status-badge
const STATUS_COLORS: Record<string, string> = {
    pending: "#f59e0b",
    confirmed: "#3b82f6",
    processing: "#8b5cf6",
    shipped: "#6366f1",
    delivered: "#22c55e",
    cancelled: "#ef4444",
    returned: "#f97316",
    refunded: "#6b7280",
};

// Status labels
const STATUS_LABELS: Record<string, string> = {
    pending: "Pending",
    confirmed: "Confirmed",
    processing: "Processing",
    shipped: "Shipped",
    delivered: "Delivered",
    cancelled: "Cancelled",
    returned: "Returned",
    refunded: "Refunded",
};

// Format currency
function formatCurrency(value: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(value);
}

// Custom tooltip
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function CustomTooltip({ active, payload }: any) {
    if (!active || !payload || !payload.length) {
        return null;
    }

    const data = payload[0].payload as StatusBreakdownData & { name: string };

    return (
        <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3">
            <p className="text-sm font-medium text-gray-900 mb-1">{data.name}</p>
            <div className="space-y-1">
                <p className="text-sm text-gray-600">
                    Orders: <span className="font-medium text-gray-900">{data.count}</span>
                </p>
                <p className="text-sm text-gray-600">
                    Revenue: <span className="font-medium text-gray-900">{formatCurrency(data.revenue)}</span>
                </p>
            </div>
        </div>
    );
}

// Custom legend
function CustomLegend({ payload }: { payload?: Array<{ value: string; color: string }> }) {
    if (!payload) return null;

    return (
        <div className="flex flex-wrap justify-center gap-3 mt-4">
            {payload.map((entry, index) => (
                <div key={index} className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                    <span className="text-xs text-gray-600">{entry.value}</span>
                </div>
            ))}
        </div>
    );
}

export function StatusChart({ data }: StatusChartProps) {
    if (!data || data.length === 0) {
        return (
            <div className="h-[300px] flex items-center justify-center text-gray-500">
                No data available for this period
            </div>
        );
    }

    // Transform data with colors and labels
    const chartData = data.map((item) => ({
        ...item,
        name: STATUS_LABELS[item.status] || item.status,
        color: STATUS_COLORS[item.status] || "#9ca3af",
    }));

    return (
        <ResponsiveContainer width="100%" height={300}>
            <PieChart>
                <Pie
                    data={chartData}
                    cx="50%"
                    cy="45%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={2}
                    dataKey="count"
                    nameKey="name"
                >
                    {chartData.map((entry, index) => (
                        <Cell key={index} fill={entry.color} stroke="white" strokeWidth={2} />
                    ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend content={<CustomLegend />} />
            </PieChart>
        </ResponsiveContainer>
    );
}
