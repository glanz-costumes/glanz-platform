/**
 * GET /api/orders/stats
 * Returns order aggregates for the vendor: total orders, pending, revenue, commission, revenue after commission
 */

import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, getVendorId } from "@/lib/api/auth";
import { createAdminClient } from "@glanz/supabase-client";

export interface OrderStats {
    totalOrders: number;
    pendingOrders: number;
    totalRevenue: number;
    totalCommission: number;
    revenueAfterCommission: number;
    availableStatuses: string[];
}

export async function GET(request: NextRequest) {
    try {
        const { user, supabase } = await getAuthenticatedUser(request);
        const vendorId = await getVendorId(supabase, user.id);

        if (!vendorId) {
            return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
        }

        const { searchParams } = new URL(request.url);
        const dateFrom = searchParams.get("date_from");
        const dateTo = searchParams.get("date_to");

        // Try with full fields first (commission_amount, vendor_payable)
        let ordersQuery = supabase
            .from("orders")
            .select("id, status, total_amount, commission_amount, vendor_payable")
            .eq("vendor_id", vendorId);

        if (dateFrom) {
            ordersQuery = ordersQuery.gte("created_at", dateFrom);
        }
        if (dateTo) {
            const endDate = new Date(dateTo);
            endDate.setDate(endDate.getDate() + 1);
            ordersQuery = ordersQuery.lt("created_at", endDate.toISOString());
        }

        let { data: orders, error } = await ordersQuery;

        // Fallback if commission_amount or vendor_payable don't exist
        if (error) {
            const errorMessage = `${error.message || ""} ${error.details || ""}`.toLowerCase();
            if (errorMessage.includes("commission_amount") || errorMessage.includes("vendor_payable") || errorMessage.includes("column") || errorMessage.includes("does not exist")) {
                console.warn("[Orders Stats] Schema drift detected, retrying with minimal select:", error.message);
                
                let fallbackQuery = supabase
                    .from("orders")
                    .select("id, status, total_amount")
                    .eq("vendor_id", vendorId);

                if (dateFrom) {
                    fallbackQuery = fallbackQuery.gte("created_at", dateFrom);
                }
                if (dateTo) {
                    const endDate = new Date(dateTo);
                    endDate.setDate(endDate.getDate() + 1);
                    fallbackQuery = fallbackQuery.lt("created_at", endDate.toISOString());
                }

                const fallbackResult = await fallbackQuery;
                orders = fallbackResult.data as any;
                error = fallbackResult.error;
            }
        }

        if (error) {
            console.error("Orders stats fetch error:", error);
            return NextResponse.json({ 
                error: "Failed to fetch order stats",
                details: error.message 
            }, { status: 500 });
        }

        const rows = orders || [];
        const totalOrders = rows.length;
        const pendingOrders = rows.filter((o) => o.status === "pending").length;
        const totalRevenue = rows.reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0);
        // Use fallback values if commission/vendor_payable columns don't exist
        const totalCommission = rows.reduce((sum, o) => sum + (Number((o as any).commission_amount) || 0), 0);
        const revenueAfterCommission = rows.reduce((sum, o) => sum + (Number((o as any).vendor_payable) || 0), 0);
        
        // Get unique statuses that have at least one order
        const availableStatuses = Array.from(new Set(rows.map(o => o.status)));

        const stats: OrderStats = {
            totalOrders,
            pendingOrders,
            totalRevenue,
            totalCommission,
            revenueAfterCommission,
            availableStatuses,
        };

        return NextResponse.json(stats);
    } catch (error) {
        console.error("Orders stats API error:", error);
        return NextResponse.json({ 
            error: "Internal server error",
            details: error instanceof Error ? error.message : String(error)
        }, { status: 500 });
    }
}
