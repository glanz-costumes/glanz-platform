/**
 * Settlements API
 * GET /api/settlements - List settlements with filtering
 * POST /api/settlements - Create new settlement
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";

async function verifyAdmin(request: NextRequest, supabase: any) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return { error: "Unauthorized", status: 401 };
  }
  
  const token = authHeader.substring(7);
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  
  if (authError || !user) {
    return { error: "Invalid token", status: 401 };
  }

  const { data: adminUser } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!adminUser || adminUser.role !== "admin") {
    return { error: "Forbidden", status: 403 };
  }

  return { user };
}

// GET - List settlements with filtering
export async function GET(request: NextRequest) {
  try {
    const supabase = createAdminClient();
    
    const auth = await verifyAdmin(request, supabase);
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { searchParams } = new URL(request.url);
    
    // Query parameters
    const vendorId = searchParams.get("vendor_id");
    const status = searchParams.get("status");
    const startDate = searchParams.get("start_date");
    const endDate = searchParams.get("end_date");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const offset = (page - 1) * limit;

    // Build query
    let query = supabase
      .from("settlements")
      .select(`
        *,
        vendor:vendors!settlements_vendor_id_fkey(
          id,
          store_name,
          business_name,
          email,
          phone
        ),
        processed_by_user:users!settlements_processed_by_fkey(
          id,
          full_name,
          email
        )
      `, { count: "exact" });

    // Apply filters
    if (vendorId) {
      query = query.eq("vendor_id", vendorId);
    }

    if (status) {
      query = query.eq("settlement_status", status);
    }

    if (startDate) {
      query = query.gte("settlement_period_start", startDate);
    }

    if (endDate) {
      query = query.lte("settlement_period_end", endDate);
    }

    // Apply ordering and pagination
    query = query.order("created_at", { ascending: false }).range(offset, offset + limit - 1);

    const { data: settlements, error, count } = await query;

    if (error) {
      console.error("Settlements fetch error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      settlements: settlements || [],
      pagination: {
        page,
        limit,
        total: count || 0,
        total_pages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (error: any) {
    console.error("Settlements API error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}

// POST - Create new settlement (simplified - based on selected orders)
export async function POST(request: NextRequest) {
  try {
    const supabase = createAdminClient();
    
    const auth = await verifyAdmin(request, supabase);
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    let body;
    try {
      body = await request.json();
    } catch (error) {
      console.error("Failed to parse request body:", error);
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400 }
      );
    }

    const { vendor_id, order_ids, settlement_amount, payment_method, reference_id, notes } = body;

    // Log the raw incoming request for debugging
    console.log("=== Settlement creation request received ===", {
      vendor_id,
      order_ids_count: order_ids?.length,
      order_ids,
      settlement_amount,
      payment_method_raw: payment_method,
      payment_method_type: typeof payment_method,
      payment_method_is_null: payment_method === null,
      payment_method_is_undefined: payment_method === undefined,
      payment_method_is_empty_string: payment_method === "",
      payment_method_length: payment_method?.length,
      payment_method_stringified: String(payment_method),
      reference_id,
      body_keys: Object.keys(body),
      body_json: JSON.stringify(body),
    });

    // Validation - order_ids is now required instead of dates
    if (!vendor_id || !order_ids || !Array.isArray(order_ids) || order_ids.length === 0) {
      return NextResponse.json(
        { error: "vendor_id and order_ids array are required" },
        { status: 400 }
      );
    }

    // Validate settlement_amount
    if (!settlement_amount || isNaN(parseFloat(settlement_amount.toString())) || parseFloat(settlement_amount.toString()) <= 0) {
      return NextResponse.json(
        { error: "settlement_amount must be a valid positive number" },
        { status: 400 }
      );
    }

    // Normalize payment_method: handle undefined, null, empty string, whitespace
    // Empty strings will cause CHECK constraint violation, so convert to null
    // Since settlement is marked as "completed", payment_method should be provided
    let normalizedPaymentMethod: string | null = null;
    if (payment_method !== null && payment_method !== undefined) {
      if (typeof payment_method === 'string') {
        const trimmed = payment_method.trim();
        // Empty string becomes null (CHECK constraint doesn't allow empty strings)
        normalizedPaymentMethod = trimmed.length > 0 ? trimmed : null;
      } else {
        // Invalid type - convert to null
        normalizedPaymentMethod = null;
      }
    }

    // Validate payment_method (required for completed settlement)
    // IMPORTANT: These values must EXACTLY match the database CHECK constraint
    const validPaymentMethods: readonly string[] = ['bank_transfer', 'upi', 'neft', 'rtgs', 'imps', 'cash', 'cheque', 'other'];
    
    // Require payment_method for completed settlement
    if (!normalizedPaymentMethod || normalizedPaymentMethod === '' || normalizedPaymentMethod === null) {
      return NextResponse.json(
        { error: "payment_method is required for settlement creation" },
        { status: 400 }
      );
    }

    // At this point, normalizedPaymentMethod is guaranteed to be a non-null, non-empty string
    // (we've already checked this above and returned early if it's null/empty)
    // Just ensure it's trimmed (it should already be trimmed, but do it again to be safe)
    if (typeof normalizedPaymentMethod !== 'string') {
      console.error("CRITICAL: normalizedPaymentMethod is not a string after validation:", {
        payment_method,
        normalizedPaymentMethod,
        type: typeof normalizedPaymentMethod,
      });
      return NextResponse.json(
        { error: "Internal error: Payment method type mismatch" },
        { status: 500 }
      );
    }

    const finalPaymentMethod = normalizedPaymentMethod.trim();
    
    // Validate payment_method is in allowed list (exact match required)
    if (!validPaymentMethods.includes(finalPaymentMethod)) {
      console.error("Invalid payment_method received:", {
        received_raw: payment_method,
        received_type: typeof payment_method,
        normalized: normalizedPaymentMethod,
        normalized_type: typeof normalizedPaymentMethod,
        final: finalPaymentMethod,
        final_type: typeof finalPaymentMethod,
        final_length: finalPaymentMethod.length,
        final_charCodes: finalPaymentMethod.split('').map(c => c.charCodeAt(0)),
        validOptions: validPaymentMethods,
        matches: validPaymentMethods.map(m => ({ 
          method: m, 
          matches: m === finalPaymentMethod, 
          equals: m === finalPaymentMethod,
          method_charCodes: m.split('').map(c => c.charCodeAt(0))
        })),
      });
      return NextResponse.json(
        { error: `Invalid payment_method "${finalPaymentMethod}". Must be exactly one of: ${validPaymentMethods.join(', ')}` },
        { status: 400 }
      );
    }

    // At this point, finalPaymentMethod is guaranteed to be a valid non-null string
    // Use this as the single source of truth for payment method
    const paymentMethodForInsert = finalPaymentMethod;

    // Validate reference_id for UPI
    if (paymentMethodForInsert === 'upi' && (!reference_id || reference_id.trim() === '')) {
      return NextResponse.json(
        { error: "reference_id is required for UPI payments" },
        { status: 400 }
      );
    }

    // Check if vendor exists
    const { data: vendor, error: vendorError } = await supabase
      .from("vendors")
      .select("id, store_name")
      .eq("id", vendor_id)
      .single();

    if (vendorError || !vendor) {
      return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
    }

    // Get the specific orders being settled (not all orders in date range)
    const { data: orders, error: ordersError } = await supabase
      .from("orders")
      .select(`
        id,
        order_number,
        total_amount,
        commission_amount,
        vendor_payable,
        payment_method_at_order_time,
        status,
        created_at,
        settlement_id
      `)
      .eq("vendor_id", vendor_id)
      .in("id", order_ids)
      .in("status", ["delivered", "shipped"]);

    if (ordersError) {
      console.error("Orders fetch error:", ordersError);
      return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
    }

    if (!orders || orders.length === 0) {
      return NextResponse.json(
        { error: "No valid orders found. Orders may have invalid status." },
        { status: 400 }
      );
    }

    // Check if any orders are already in a settlement
    const alreadySettled = orders.filter(o => o.settlement_id !== null);
    if (alreadySettled.length > 0) {
      return NextResponse.json(
        { error: `${alreadySettled.length} order(s) are already settled` },
        { status: 400 }
      );
    }

    // Verify all requested orders were found
    if (orders.length !== order_ids.length) {
      return NextResponse.json(
        { error: `Only ${orders.length} out of ${order_ids.length} orders were found and valid` },
        { status: 400 }
      );
    }

    // Auto-calculate dates from selected orders (for settlement_period_start/end)
    const orderDates = orders.map(o => new Date(o.created_at));
    const minDate = new Date(Math.min(...orderDates.map(d => d.getTime())));
    const maxDate = new Date(Math.max(...orderDates.map(d => d.getTime())));
    
    // Set to first day of min month and last day of max month
    const settlementPeriodStart = new Date(minDate.getFullYear(), minDate.getMonth(), 1).toISOString().split('T')[0];
    const settlementPeriodEnd = new Date(maxDate.getFullYear(), maxDate.getMonth() + 1, 0).toISOString().split('T')[0];

    // Calculate settlement amounts for reference
    let totalOrders = orders.length;
    let totalOrderAmount = 0;
    let totalCommission = 0;

    for (const order of orders) {
      totalOrderAmount += parseFloat(order.total_amount.toString());
      totalCommission += parseFloat(order.commission_amount?.toString() || "0");
    }

    // Use provided settlement_amount (from UI - already calculated from selected orders)
    const finalNetAmount = Math.abs(parseFloat(settlement_amount.toString()));

    // Final validation: Ensure paymentMethodForInsert is exactly one of the allowed values
    // This is a safety check to prevent any edge cases before inserting
    if (!paymentMethodForInsert || typeof paymentMethodForInsert !== 'string' || paymentMethodForInsert.length === 0) {
      console.error("CRITICAL: paymentMethodForInsert is invalid:", {
        paymentMethodForInsert,
        type: typeof paymentMethodForInsert,
        finalPaymentMethod,
      });
      return NextResponse.json(
        { error: "Internal error: Payment method is invalid or empty" },
        { status: 500 }
      );
    }

    if (!validPaymentMethods.includes(paymentMethodForInsert)) {
      console.error("CRITICAL: paymentMethodForInsert failed final validation:", {
        paymentMethodForInsert,
        type: typeof paymentMethodForInsert,
        length: paymentMethodForInsert.length,
        charCodes: paymentMethodForInsert.split('').map(c => c.charCodeAt(0)),
        validOptions: validPaymentMethods,
        matches: validPaymentMethods.map(m => ({ 
          method: m, 
          matches: m === paymentMethodForInsert,
          charCodes: m.split('').map(c => c.charCodeAt(0))
        })),
      });
      return NextResponse.json(
        { error: "Internal error: Invalid payment method after validation" },
        { status: 500 }
      );
    }

    // Prepare insert data
    // Note: paymentMethodForInsert is guaranteed to be a valid non-null string at this point (after all validation)
    // DO NOT use any transformations - use the validated value directly
    const insertData: {
      vendor_id: string;
      settlement_period_start: string;
      settlement_period_end: string;
      total_orders: number;
      total_order_amount: number;
      total_commission: number;
      net_settlement_amount: number;
      settlement_status: "completed";
      settlement_date: string;
      payment_method: string; // This MUST be one of: 'bank_transfer', 'upi', 'neft', 'rtgs', 'imps', 'cash', 'cheque', 'other'
      payout_reference: string | null;
      notes: string | null;
      processed_by: string;
      processed_at: string;
    } = {
      vendor_id,
      settlement_period_start: settlementPeriodStart,
      settlement_period_end: settlementPeriodEnd,
      total_orders: totalOrders,
      total_order_amount: totalOrderAmount,
      total_commission: totalCommission,
      net_settlement_amount: finalNetAmount,
      settlement_status: "completed",
      settlement_date: new Date().toISOString().split('T')[0],
      payment_method: paymentMethodForInsert, // Use the validated value directly - DO NOT transform
      payout_reference: reference_id?.trim() || null,
      notes: notes?.trim() || null,
      processed_by: auth.user.id,
      processed_at: new Date().toISOString(),
    };

    // CRITICAL: Final validation - ensure payment_method is exactly one of the valid values
    // This is the absolute last check before sending to database
    // This should NEVER fail if our code is correct, but we check anyway as a safety net
    if (!insertData.payment_method || typeof insertData.payment_method !== 'string' || insertData.payment_method.length === 0) {
      console.error("CRITICAL ERROR: payment_method is invalid in insertData!", {
        payment_method: insertData.payment_method,
        type: typeof insertData.payment_method,
        paymentMethodForInsert,
        finalPaymentMethod,
        normalizedPaymentMethod,
      });
      return NextResponse.json(
        { error: "Internal error: Payment method is invalid" },
        { status: 500 }
      );
    }

    if (!validPaymentMethods.includes(insertData.payment_method)) {
      console.error("CRITICAL ERROR: payment_method is not in valid list!", {
        payment_method: insertData.payment_method,
        type: typeof insertData.payment_method,
        length: insertData.payment_method.length,
        charCodes: insertData.payment_method.split('').map(c => c.charCodeAt(0)),
        validOptions: validPaymentMethods,
        equals_check: validPaymentMethods.map(m => ({ method: m, equals: m === insertData.payment_method })),
        paymentMethodForInsert,
        finalPaymentMethod,
        normalizedPaymentMethod,
      });
      return NextResponse.json(
        { error: `Internal error: Invalid payment method "${insertData.payment_method}". Valid options: ${validPaymentMethods.join(', ')}` },
        { status: 500 }
      );
    }

    // Final safety check: Ensure payment_method is set correctly in insertData (should never fail if code is correct)
    if (!insertData.payment_method || typeof insertData.payment_method !== 'string' || insertData.payment_method.length === 0) {
      console.error("CRITICAL: payment_method is invalid in insertData (this should never happen):", {
        paymentMethodForInsert,
        insertDataPaymentMethod: insertData.payment_method,
        insertDataKeys: Object.keys(insertData),
        insertData: JSON.stringify(insertData),
      });
      return NextResponse.json(
        { error: "Internal error: Payment method is invalid in insert data" },
        { status: 500 }
      );
    }

    // Verify it matches one of the valid options (should never fail if code is correct)
    if (!validPaymentMethods.includes(insertData.payment_method)) {
      console.error("CRITICAL: insertData.payment_method is not in valid options (this should never happen):", {
        paymentMethodForInsert,
        insertDataPaymentMethod: insertData.payment_method,
        type: typeof insertData.payment_method,
        length: insertData.payment_method.length,
        charCodes: insertData.payment_method.split('').map(c => c.charCodeAt(0)),
        validOptions: validPaymentMethods,
        insertData: JSON.stringify(insertData),
      });
      return NextResponse.json(
        { error: "Internal error: Payment method value mismatch" },
        { status: 500 }
      );
    }

    console.log("Creating settlement with data:", {
      vendor_id: insertData.vendor_id,
      payment_method: insertData.payment_method,
      payment_method_type: typeof insertData.payment_method,
      payment_method_length: insertData.payment_method.length,
      payment_method_charCodes: insertData.payment_method.split('').map(c => c.charCodeAt(0)),
      payment_method_valid: validPaymentMethods.includes(insertData.payment_method),
      payment_method_equals_check: validPaymentMethods.map(m => ({ method: m, equals: m === insertData.payment_method })),
      valid_options: validPaymentMethods,
      settlement_status: insertData.settlement_status,
      order_count: order_ids.length,
      insert_data_json: JSON.stringify(insertData),
    });

    // Create settlement - mark as completed since payment details are recorded
    const { data: settlement, error: settlementError } = await supabase
      .from("settlements")
      .insert(insertData)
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

    if (settlementError || !settlement) {
      console.error("Settlement creation error:", {
        error: settlementError,
        error_code: settlementError?.code,
        error_message: settlementError?.message,
        error_details: settlementError?.details,
        error_hint: settlementError?.hint,
        error_constraint: (settlementError as any)?.constraint,
        payment_method_received_raw: payment_method,
        payment_method_type_raw: typeof payment_method,
        payment_method_normalized: normalizedPaymentMethod,
        payment_method_final: finalPaymentMethod,
        payment_method_for_insert: paymentMethodForInsert,
        insert_data_payment_method: insertData.payment_method,
        payment_method_final_type: typeof insertData.payment_method,
        payment_method_final_length: insertData.payment_method?.length,
        insert_data_keys: Object.keys(insertData),
        valid_options: validPaymentMethods,
        insert_data_json: JSON.stringify(insertData),
      });
      
      // Provide more helpful error message for constraint violations
      if (settlementError?.code === '23514') {
        // CHECK constraint violation
        const constraintName = (settlementError as any)?.constraint || 'unknown';
        const errorMessage = settlementError?.message || '';
        const errorHint = settlementError?.hint || '';
        
        // Check if this is a payment_method constraint violation
        // PostgreSQL auto-generates constraint names, so check both constraint name and message/hint
        const isPaymentMethodError = 
          constraintName.toLowerCase().includes('payment_method') ||
          errorMessage.toLowerCase().includes('payment_method') ||
          errorHint.toLowerCase().includes('payment_method') ||
          errorMessage.includes("'bank_transfer'") ||
          errorMessage.includes("'upi'") ||
          errorMessage.includes("'cash'");
        
        if (isPaymentMethodError) {
          return NextResponse.json(
            { 
              error: `Invalid payment_method value violates database constraint.`,
              details: {
                received_value: insertData.payment_method,
                value_type: typeof insertData.payment_method,
                value_length: insertData.payment_method?.length,
                value_stringified: String(insertData.payment_method),
                value_json: JSON.stringify(insertData.payment_method),
                value_charCodes: insertData.payment_method?.split('').map(c => c.charCodeAt(0)),
                valid_options: validPaymentMethods,
                constraint_name: constraintName,
                database_message: errorMessage,
                database_hint: errorHint,
                error_code: settlementError.code,
              },
              code: "PAYMENT_METHOD_CONSTRAINT_VIOLATION",
              debug: {
                payment_method_received_raw: payment_method,
                payment_method_final: finalPaymentMethod,
                payment_method_for_insert: paymentMethodForInsert,
                insert_data_keys: Object.keys(insertData),
              }
            },
            { status: 400 }
          );
        }
        
        // Other constraint violations
        return NextResponse.json(
          { 
            error: "Data validation failed - constraint violation",
            details: {
              constraint: constraintName,
              message: settlementError.message,
              hint: settlementError.hint,
              insert_data: insertData,
            },
            code: "CONSTRAINT_VIOLATION",
          },
          { status: 400 }
        );
      }
      
      return NextResponse.json(
        { 
          error: settlementError?.message || "Failed to create settlement",
          details: settlementError?.details,
          hint: settlementError?.hint,
          code: settlementError?.code,
          constraint: (settlementError as any)?.constraint,
        },
        { status: 500 }
      );
    }

    // Link orders to settlement (Update order settlement_id)
    const { error: updateError } = await supabase
      .from("orders")
      .update({
        settlement_id: settlement.id,
        settlement_status: "settled",
        payout_reference: reference_id?.trim() || null,
      })
      .in("id", order_ids);

    if (updateError) {
      console.error("Order update error:", updateError);
      // Don't fail settlement creation, but log the error
      // In production, you might want to rollback settlement here
    }

    // Log audit event (non-blocking)
    try {
      const ipAddress = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || null;
      const userAgent = request.headers.get("user-agent") || "unknown";
      
      await supabase.from("audit_logs").insert({
        user_id: auth.user.id,
        action: "settlement_created",
        resource_type: "settlement",
        resource_id: settlement.id,
        changes: {
          vendor_id: { from: null, to: vendor_id },
          settlement_period_start: { from: null, to: settlementPeriodStart },
          settlement_period_end: { from: null, to: settlementPeriodEnd },
          total_orders: { from: null, to: totalOrders },
          net_settlement_amount: { from: null, to: finalNetAmount },
          payment_method: { from: null, to: paymentMethodForInsert },
          payout_reference: { from: null, to: reference_id },
        },
        ip_address: ipAddress,
        user_agent: userAgent,
        metadata: {
          orders_count: totalOrders,
          orders_included: order_ids,
          settlement_amount: finalNetAmount,
          notes: notes || null,
        },
      });
    } catch (auditError) {
      console.error("Failed to log audit event:", auditError);
      // Non-blocking
    }

    return NextResponse.json({
      success: true,
      settlement,
      orders_count: totalOrders,
      message: `Settlement created successfully for ${totalOrders} order(s)`,
    }, { status: 201 });
  } catch (error: any) {
    console.error("Settlement creation API error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
