/**
 * Settlement Detail API
 * GET /api/settlements/[id] - Get settlement details with orders
 * PATCH /api/settlements/[id] - Update settlement status
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";
import { getClientIP } from "@/lib/server-auth-utils";
import { getCachedAdmin } from "@/lib/auth-cache";

// Legacy verifyAdmin for backward compatibility
async function verifyAdmin(request: NextRequest, supabase: any) {
  const auth = await getCachedAdmin(request, supabase);
  if ("error" in auth) {
    return { error: auth.error, status: auth.status };
  }
  return { user: auth.user };
}

// GET - Get settlement details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createAdminClient();
    
    // Use cached auth verification (60s TTL)
    const auth = await getCachedAdmin(request, supabase);
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    // Get settlement with vendor info
    const { data: settlement, error: settlementError } = await supabase
      .from("settlements")
      .select(`
        *,
        vendor:vendors!settlements_vendor_id_fkey(
          id,
          store_name,
          business_name,
          email,
          phone,
          bank_account_number,
          bank_ifsc_code,
          bank_account_holder_name,
          bank_name,
          bank_upi
        ),
        processed_by_user:users!settlements_processed_by_fkey(
          id,
          full_name,
          email
        )
      `)
      .eq("id", id)
      .single();

    if (settlementError || !settlement) {
      return NextResponse.json({ error: "Settlement not found" }, { status: 404 });
    }

    // Get orders in this settlement
    const { data: orders, error: ordersError } = await supabase
      .from("orders")
      .select(`
        id,
        order_number,
        status,
        total_amount,
        commission_amount,
        vendor_payable,
        payment_method_at_order_time,
        plan_at_order_time,
        created_at,
        customer:users!orders_customer_id_fkey(
          id,
          full_name,
          email
        )
      `)
      .eq("settlement_id", id)
      .order("created_at", { ascending: false });

    if (ordersError) {
      console.error("Orders fetch error:", ordersError);
    }

    return NextResponse.json({
      settlement: {
        ...settlement,
        orders: orders || [],
      },
    });
  } catch (error: any) {
    console.error("Settlement detail API error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}

// PATCH - Update settlement
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createAdminClient();
    
    // Use cached auth verification (60s TTL)
    const auth = await getCachedAdmin(request, supabase);
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    // Get current settlement - only needed columns
    const { data: currentSettlement, error: fetchError } = await supabase
      .from("settlements")
      .select("id, vendor_id, settlement_period_start, settlement_period_end, total_orders, total_order_amount, total_commission, total_refunds, net_settlement_amount, settlement_status, settlement_date, payout_reference, payment_method, notes, processed_by, processed_at, created_at, updated_at")
      .eq("id", id)
      .single();

    if (fetchError || !currentSettlement) {
      return NextResponse.json({ error: "Settlement not found" }, { status: 404 });
    }

    const body = await request.json();
    const { 
      settlement_status, 
      payout_reference, 
      payment_method, 
      settlement_date,
      notes 
    } = body;

    // Build update object
    const updateData: any = {
      updated_at: new Date().toISOString(),
    };

    // Track changes for audit logging
    const changes: Record<string, { from: any; to: any }> = {};

    if (settlement_status && settlement_status !== currentSettlement.settlement_status) {
      const validStatuses = ["pending", "processing", "completed", "failed", "cancelled"];
      
      if (!validStatuses.includes(settlement_status)) {
        return NextResponse.json({ error: "Invalid settlement status" }, { status: 400 });
      }

      updateData.settlement_status = settlement_status;
      changes.settlement_status = {
        from: currentSettlement.settlement_status,
        to: settlement_status,
      };

      // Auto-set processed_by and processed_at when status changes to completed
      if (settlement_status === "completed") {
        updateData.processed_by = auth.user.id;
        updateData.processed_at = new Date().toISOString();
        if (!settlement_date) {
          updateData.settlement_date = new Date().toISOString().split("T")[0];
        }
      }
    }

    if (payout_reference !== undefined && payout_reference !== currentSettlement.payout_reference) {
      updateData.payout_reference = payout_reference;
      changes.payout_reference = {
        from: currentSettlement.payout_reference ?? null,
        to: payout_reference ?? null,
      };
    }

    if (payment_method !== undefined && payment_method !== currentSettlement.payment_method) {
      updateData.payment_method = payment_method;
      changes.payment_method = {
        from: currentSettlement.payment_method ?? null,
        to: payment_method ?? null,
      };
    }

    if (settlement_date !== undefined && settlement_date !== currentSettlement.settlement_date) {
      updateData.settlement_date = settlement_date;
      changes.settlement_date = {
        from: currentSettlement.settlement_date ?? null,
        to: settlement_date ?? null,
      };
    }

    if (notes !== undefined && notes !== currentSettlement.notes) {
      updateData.notes = notes;
      changes.notes = {
        from: currentSettlement.notes ?? null,
        to: notes ?? null,
      };
    }

    // Update settlement
    const { data: settlement, error: updateError } = await supabase
      .from("settlements")
      .update(updateData)
      .eq("id", id)
      .select(`
        *,
        vendor:vendors!settlements_vendor_id_fkey(
          id,
          store_name,
          business_name,
          email
        )
      `)
      .single();

    if (updateError) {
      console.error("Settlement update error:", updateError);
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    // Log audit event (non-blocking)
    if (Object.keys(changes).length > 0) {
      try {
        const ipAddress = getClientIP(request);
        const userAgent = request.headers.get("user-agent") || "unknown";
        
        await supabase.from("audit_logs").insert({
          user_id: auth.user.id,
          action: "settlement_status_changed",
          resource_type: "settlement",
          resource_id: id,
          changes: changes as Record<string, unknown>,
          ip_address: ipAddress,
          user_agent: userAgent,
          metadata: {
            vendor_id: currentSettlement.vendor_id,
            settlement_period_start: currentSettlement.settlement_period_start,
            settlement_period_end: currentSettlement.settlement_period_end,
            net_settlement_amount: currentSettlement.net_settlement_amount,
          },
        });
      } catch (auditError) {
        console.error("Failed to log settlement audit:", auditError);
      }
    }

    return NextResponse.json({ success: true, settlement });
  } catch (error: any) {
    console.error("Settlement update API error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
