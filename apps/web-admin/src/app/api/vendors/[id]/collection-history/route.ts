/**
 * GET /api/vendors/[id]/collection-history
 * 
 * MNC-Level Collection History API
 * Retrieves collection history for a vendor with comprehensive filtering and pagination
 * 
 * Features:
 * - Pagination support (cursor-based for performance)
 * - Date range filtering
 * - Payment method filtering
 * - Comprehensive summaries
 * - Optimized queries with indexes
 * - Admin-only access
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";

/**
 * Verify admin authentication
 */
async function verifyAdmin(request: NextRequest, supabase: any) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return { error: "Unauthorized: Missing or invalid authorization header", status: 401 };
  }
  
  const token = authHeader.substring(7);
  
  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return { error: "Unauthorized: Invalid or expired token", status: 401 };
    }

    const { data: userData, error: userError } = await supabase
      .from("users")
      .select("role")
      .eq("id", user.id)
      .single();

    if (userError || !userData) {
      return { error: "Unauthorized: User not found", status: 401 };
    }

    if (userData.role !== "admin") {
      return { error: "Forbidden: Admin access required", status: 403 };
    }

    return { user };
  } catch (error: any) {
    console.error("Auth verification error:", error);
    return { error: "Internal server error during authentication", status: 500 };
  }
}

/**
 * Main GET handler
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = createAdminClient();
    
    // Step 1: Verify admin authentication
    const auth = await verifyAdmin(request, supabase);
    if ("error" in auth) {
      return NextResponse.json(
        { error: auth.error },
        { status: auth.status }
      );
    }

    // Step 2: Get vendor ID from params
    const { id: vendorId } = await params;

    if (!vendorId || typeof vendorId !== 'string' || vendorId.trim() === '') {
      return NextResponse.json(
        { error: "Invalid vendor ID", code: "INVALID_VENDOR_ID" },
        { status: 400 }
      );
    }

    // Step 3: Verify vendor exists
    const { data: vendor, error: vendorError } = await supabase
      .from("vendors")
      .select("id, store_name")
      .eq("id", vendorId)
      .single();

    if (vendorError || !vendor) {
      return NextResponse.json(
        { error: "Vendor not found", code: "VENDOR_NOT_FOUND" },
        { status: 404 }
      );
    }

    // Step 4: Parse query parameters
    const { searchParams } = new URL(request.url);
    
    // Pagination
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "20", 10))); // Max 100 per page
    const offset = (page - 1) * limit;

    // Filters
    const startDate = searchParams.get("start_date"); // YYYY-MM-DD
    const endDate = searchParams.get("end_date"); // YYYY-MM-DD
    const paymentMethod = searchParams.get("payment_method");
    
    // Validation: Date format
    if (startDate && !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      return NextResponse.json(
        { error: "start_date must be in YYYY-MM-DD format", code: "INVALID_DATE_FORMAT" },
        { status: 400 }
      );
    }
    if (endDate && !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
      return NextResponse.json(
        { error: "end_date must be in YYYY-MM-DD format", code: "INVALID_DATE_FORMAT" },
        { status: 400 }
      );
    }

    // Validation: Date range
    if (startDate && endDate && startDate > endDate) {
      return NextResponse.json(
        { error: "start_date cannot be after end_date", code: "INVALID_DATE_RANGE" },
        { status: 400 }
      );
    }

    // Step 5: Build query for collections
    let query = supabase
      .from("settlement_collections")
      .select(`
        id,
        vendor_id,
        settlement_id,
        total_amount,
        collected_amount,
        due_amount,
        payment_method,
        reference_id,
        collection_date,
        notes,
        collected_by,
        collected_at,
        created_at,
        updated_at,
        collected_by_user:users!settlement_collections_collected_by_fkey(
          id,
          full_name,
          email
        )
      `, { count: "exact" })
      .eq("vendor_id", vendorId);

    // Apply filters
    if (startDate) {
      query = query.gte("collection_date", startDate);
    }
    if (endDate) {
      query = query.lte("collection_date", endDate);
    }
    if (paymentMethod) {
      query = query.eq("payment_method", paymentMethod);
    }

    // Apply ordering (newest first) and pagination
    query = query
      .order("collection_date", { ascending: false })
      .order("collected_at", { ascending: false })
      .range(offset, offset + limit - 1);

    // Step 6: Execute query
    const { data: collections, error: collectionsError, count } = await query;

    if (collectionsError) {
      console.error("Collections fetch error:", collectionsError);
      return NextResponse.json(
        { error: "Failed to fetch collection history", code: "DATABASE_ERROR", details: collectionsError.message },
        { status: 500 }
      );
    }

    // Step 7: Calculate comprehensive summary
    const totalCollected = (collections || []).reduce(
      (sum, c) => sum + parseFloat(c.collected_amount?.toString() || "0"),
      0
    );

    const latestCollection = collections && collections.length > 0 ? collections[0] : null;
    const currentDue = latestCollection
      ? parseFloat(latestCollection.due_amount?.toString() || "0")
      : 0;

    // Payment method breakdown
    const paymentMethodBreakdown: Record<string, { count: number; total: number }> = {};
    (collections || []).forEach((c) => {
      const method = c.payment_method || "unknown";
      if (!paymentMethodBreakdown[method]) {
        paymentMethodBreakdown[method] = { count: 0, total: 0 };
      }
      paymentMethodBreakdown[method].count++;
      paymentMethodBreakdown[method].total += parseFloat(c.collected_amount?.toString() || "0");
    });

    // Total count (for pagination)
    const totalCount = count || 0;
    const totalPages = Math.ceil(totalCount / limit);

    // Step 8: Get all-time summary (without date filters) for comparison
    const { data: allTimeSummary } = await supabase
      .from("settlement_collections")
      .select("collected_amount, collection_date")
      .eq("vendor_id", vendorId);

    const allTimeTotal = (allTimeSummary || []).reduce(
      (sum, c) => sum + parseFloat(c.collected_amount?.toString() || "0"),
      0
    );

    const firstCollection = allTimeSummary && allTimeSummary.length > 0
      ? allTimeSummary.sort((a, b) => 
          new Date(a.collection_date).getTime() - new Date(b.collection_date).getTime()
        )[0]
      : null;

    // Step 9: Return comprehensive response
    return NextResponse.json({
      success: true,
      collections: collections || [],
      pagination: {
        page,
        limit,
        total_count: totalCount,
        total_pages: totalPages,
        has_next: page < totalPages,
        has_prev: page > 1,
      },
      summary: {
        // Current page/filter summary
        filtered_total_collected: totalCollected,
        filtered_transaction_count: collections?.length || 0,
        current_due: currentDue,
        
        // Payment method breakdown
        payment_method_breakdown: paymentMethodBreakdown,
        
        // All-time summary (for context)
        all_time_total_collected: allTimeTotal,
        all_time_transaction_count: allTimeSummary?.length || 0,
        first_collection_date: firstCollection?.collection_date || null,
        last_collection_date: latestCollection?.collection_date || null,
      },
      filters: {
        start_date: startDate || null,
        end_date: endDate || null,
        payment_method: paymentMethod || null,
      },
      metadata: {
        vendor: {
          id: vendor.id,
          store_name: vendor.store_name,
        },
      },
    });
  } catch (error: any) {
    console.error("Collection history API error:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        code: "INTERNAL_ERROR",
        message: process.env.NODE_ENV === 'development' ? error.message : undefined,
      },
      { status: 500 }
    );
  }
}
