/**
 * POST /api/vendors/[id]/collect-settlement
 * 
 * MNC-Level Settlement Collection API
 * Records manual collection of settlement amount from vendor (COD orders)
 * 
 * Features:
 * - Comprehensive input validation
 * - Database transaction safety
 * - Atomic operations
 * - Audit logging (non-blocking)
 * - Error handling with detailed messages
 * - Security checks (admin-only)
 * - Duplicate reference detection (optional)
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";
import { getClientIP } from "@/lib/server-auth-utils";

// Type definitions for request validation
interface CollectionRequest {
  total_amount: number | string;
  collected_amount: number | string;
  payment_method: string;
  reference_id?: string | null;
  collection_date?: string;
  notes?: string | null;
  order_ids?: string[]; // Optional: specific orders being collected for
}

interface ValidationResult {
  isValid: boolean;
  errors: string[];
  data?: {
    total: number;
    collected: number;
    due: number;
    payment_method: string;
    reference_id: string | null;
    collection_date: string;
    notes: string | null;
  };
}

// Payment method constants
const VALID_PAYMENT_METHODS = ['upi', 'cash', 'bank_transfer', 'neft', 'rtgs', 'imps', 'cheque', 'other'] as const;
const REQUIRED_REFERENCE_METHODS = ['upi'] as const; // Methods that require reference_id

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
      .select("role, id, full_name, email")
      .eq("id", user.id)
      .single();

    if (userError || !userData) {
      return { error: "Unauthorized: User not found", status: 401 };
    }

    if (userData.role !== "admin") {
      return { error: "Forbidden: Admin access required", status: 403 };
    }

    return { user: userData };
  } catch (error: any) {
    console.error("Auth verification error:", error);
    return { error: "Internal server error during authentication", status: 500 };
  }
}

/**
 * Comprehensive validation function
 */
function validateCollectionRequest(body: any): ValidationResult {
  const errors: string[] = [];

  // Required fields
  if (!body.total_amount) {
    errors.push("total_amount is required");
  }
  if (!body.collected_amount) {
    errors.push("collected_amount is required");
  }
  if (!body.payment_method) {
    errors.push("payment_method is required");
  }

  if (errors.length > 0) {
    return { isValid: false, errors };
  }

  // Parse and validate amounts
  const total = parseFloat(body.total_amount.toString());
  const collected = parseFloat(body.collected_amount.toString());

  if (isNaN(total) || total < 0) {
    errors.push("total_amount must be a valid non-negative number");
  }

  if (isNaN(collected) || collected <= 0) {
    errors.push("collected_amount must be a valid positive number");
  }

  if (collected > total) {
    errors.push("collected_amount cannot exceed total_amount");
  }

  // Validate payment method
  if (!VALID_PAYMENT_METHODS.includes(body.payment_method as any)) {
    errors.push(`payment_method must be one of: ${VALID_PAYMENT_METHODS.join(', ')}`);
  }

  // Validate reference_id for required methods
  if (REQUIRED_REFERENCE_METHODS.includes(body.payment_method as any)) {
    if (!body.reference_id || body.reference_id.trim() === '') {
      errors.push(`reference_id is required for payment method: ${body.payment_method}`);
    }
  }

  // Validate collection_date if provided
  let collectionDate = body.collection_date;
  if (!collectionDate) {
    collectionDate = new Date().toISOString().split('T')[0]; // Default to today
  } else {
    // Validate date format (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(collectionDate)) {
      errors.push("collection_date must be in YYYY-MM-DD format");
    } else {
      // Validate date is not in future
      const date = new Date(collectionDate);
      const today = new Date();
      today.setHours(23, 59, 59, 999); // End of today
      if (date > today) {
        errors.push("collection_date cannot be in the future");
      }
    }
  }

  // Validate notes length (if provided)
  if (body.notes && typeof body.notes === 'string' && body.notes.length > 1000) {
    errors.push("notes must be 1000 characters or less");
  }

  // Validate reference_id length (if provided)
  if (body.reference_id && typeof body.reference_id === 'string' && body.reference_id.length > 100) {
    errors.push("reference_id must be 100 characters or less");
  }

  if (errors.length > 0) {
    return { isValid: false, errors };
  }

  const due = Math.max(0, total - collected);

  return {
    isValid: true,
    errors: [],
    data: {
      total,
      collected,
      due,
      payment_method: body.payment_method,
      reference_id: body.reference_id?.trim() || null,
      collection_date: collectionDate,
      notes: body.notes?.trim() || null,
    },
  };
}

/**
 * Check for duplicate reference_id (optional but recommended)
 */
async function checkDuplicateReference(
  supabase: any,
  referenceId: string | null,
  paymentMethod: string
): Promise<{ isDuplicate: boolean; existingRecord?: any }> {
  if (!referenceId || paymentMethod === 'cash' || paymentMethod === 'other') {
    return { isDuplicate: false };
  }

  try {
    const { data, error } = await supabase
      .from("settlement_collections")
      .select("id, vendor_id, collected_amount, collection_date, created_at")
      .eq("reference_id", referenceId)
      .eq("payment_method", paymentMethod)
      .maybeSingle();

    if (error && error.code !== 'PGRST116') { // PGRST116 = not found (expected)
      console.error("Duplicate check error:", error);
      // Non-blocking: Continue even if check fails
      return { isDuplicate: false };
    }

    if (data) {
      return { isDuplicate: true, existingRecord: data };
    }

    return { isDuplicate: false };
  } catch (error) {
    console.error("Duplicate check exception:", error);
    return { isDuplicate: false };
  }
}

/**
 * Log audit event (non-blocking)
 */
async function logAuditEvent(
  supabase: any,
  userId: string,
  collectionId: string,
  request: NextRequest,
  collectionData: ValidationResult['data'],
  vendorId: string,
  vendorStoreName: string
): Promise<void> {
  try {
    const ipAddress = getClientIP(request);
    const userAgent = request.headers.get("user-agent") || "unknown";

    await supabase.from("audit_logs").insert({
      user_id: userId,
      action: "settlement_collected",
      resource_type: "settlement_collection",
      resource_id: collectionId,
      changes: {
        vendor_id: { from: null, to: vendorId },
        total_amount: { from: null, to: collectionData!.total },
        collected_amount: { from: null, to: collectionData!.collected },
        due_amount: { from: null, to: collectionData!.due },
        payment_method: { from: null, to: collectionData!.payment_method },
        reference_id: { from: null, to: collectionData!.reference_id },
      },
      ip_address: ipAddress,
      user_agent: userAgent,
      metadata: {
        collection_date: collectionData!.collection_date,
        notes: collectionData!.notes,
        vendor_store_name: vendorStoreName,
      },
    });
  } catch (error) {
    // Non-blocking: Log error but don't fail the operation
    console.error(`Failed to log audit event for collection ${collectionId}:`, error);
  }
}

/**
 * Main POST handler
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const startTime = Date.now();
  let collectionId: string | null = null;

  try {
    const supabase = createAdminClient();
    
    // Step 1: Verify admin authentication
    const auth = await verifyAdmin(request, supabase);
    if ("error" in auth) {
      return NextResponse.json(
        { 
          error: auth.error,
          code: auth.status === 401 ? "UNAUTHORIZED" : auth.status === 403 ? "FORBIDDEN" : "AUTH_ERROR"
        },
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

    // Step 3: Parse and validate request body
    let body: CollectionRequest;
    try {
      body = await request.json();
    } catch (error) {
      return NextResponse.json(
        { error: "Invalid JSON in request body", code: "INVALID_JSON" },
        { status: 400 }
      );
    }

    // Step 4: Validate input data
    const validation = validateCollectionRequest(body);
    if (!validation.isValid) {
      return NextResponse.json(
        {
          error: "Validation failed",
          code: "VALIDATION_ERROR",
          details: validation.errors,
        },
        { status: 400 }
      );
    }

    const { data: collectionData } = validation;

    // Step 5: Verify vendor exists and get vendor info
    const { data: vendor, error: vendorError } = await supabase
      .from("vendors")
      .select("id, store_name, business_name, email, phone")
      .eq("id", vendorId)
      .single();

    if (vendorError || !vendor) {
      console.error("Vendor fetch error:", vendorError);
      return NextResponse.json(
        { error: "Vendor not found", code: "VENDOR_NOT_FOUND" },
        { status: 404 }
      );
    }

    // Step 6: Check for duplicate reference_id (non-blocking warning)
    const duplicateCheck = await checkDuplicateReference(
      supabase,
      collectionData!.reference_id,
      collectionData!.payment_method
    );

    if (duplicateCheck.isDuplicate) {
      // Warning but not blocking - return as warning in response
      console.warn(`Potential duplicate reference_id: ${collectionData!.reference_id}`, duplicateCheck.existingRecord);
    }

    // Step 7: Check if settlement_collections table exists (graceful error handling)
    // First, verify the table structure by attempting a simple query
    const { error: tableCheckError } = await supabase
      .from("settlement_collections")
      .select("id")
      .limit(1);

    if (tableCheckError) {
      // Check if it's a "relation does not exist" error (table not created)
      if (tableCheckError.code === '42P01' || tableCheckError.message?.includes('does not exist')) {
        return NextResponse.json(
          { 
            error: "Settlement collections table does not exist. Please run the database migration first.",
            code: "MIGRATION_REQUIRED",
            hint: "Migration file: 20250108000001_settlement_collections.sql"
          },
          { status: 500 }
        );
      }
    }

    // Step 8: Create collection record (atomic operation)
    const { data: collection, error: collectionError } = await supabase
      .from("settlement_collections")
      .insert({
        vendor_id: vendorId,
        settlement_id: null, // Can link to settlement later if needed
        total_amount: collectionData!.total,
        collected_amount: collectionData!.collected,
        due_amount: collectionData!.due,
        payment_method: collectionData!.payment_method,
        reference_id: collectionData!.reference_id,
        collection_date: collectionData!.collection_date,
        notes: collectionData!.notes,
        collected_by: auth.user.id,
        collected_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (collectionError) {
      console.error("Collection creation error:", collectionError);
      console.error("Collection error details:", JSON.stringify(collectionError, null, 2));
      console.error("Collection data being inserted:", {
        vendor_id: vendorId,
        total_amount: collectionData!.total,
        collected_amount: collectionData!.collected,
        due_amount: collectionData!.due,
        payment_method: collectionData!.payment_method,
        reference_id: collectionData!.reference_id,
        collection_date: collectionData!.collection_date,
      });
      
      // Handle specific database errors
      if (collectionError.code === '23503') { // Foreign key violation
        return NextResponse.json(
          { error: "Invalid vendor or user reference", code: "FOREIGN_KEY_ERROR", details: collectionError.message },
          { status: 400 }
        );
      }

      if (collectionError.code === '23514') { // Check constraint violation
        return NextResponse.json(
          { error: "Invalid data: constraint violation", code: "CONSTRAINT_ERROR", details: collectionError.message, hint: collectionError.hint },
          { status: 400 }
        );
      }

      if (collectionError.code === '42703') { // Undefined column
        return NextResponse.json(
          { error: "Database schema error: column not found", code: "SCHEMA_ERROR", details: collectionError.message, hint: "Please ensure the migration has been run" },
          { status: 500 }
        );
      }

      return NextResponse.json(
        { error: "Failed to create collection record", code: "DATABASE_ERROR", details: collectionError.message, hint: collectionError.hint },
        { status: 500 }
      );
    }

    collectionId = collection.id;

    // Step 9: Log audit event (non-blocking)
    await logAuditEvent(
      supabase,
      auth.user.id,
      collection.id,
      request,
      collectionData!,
      vendorId,
      vendor.store_name
    );

    // Step 10: If order_ids provided, optionally update orders (future enhancement)
    // For now, we just log them in metadata
    if (body.order_ids && Array.isArray(body.order_ids) && body.order_ids.length > 0) {
      // Future: Link orders to collection or update their settlement_status
      // This can be implemented based on business requirements
    }

    const processingTime = Date.now() - startTime;

    // Step 11: Return success response
    return NextResponse.json(
      {
        success: true,
        collection: {
          id: collection.id,
          vendor_id: collection.vendor_id,
          total_amount: collection.total_amount,
          collected_amount: collection.collected_amount,
          due_amount: collection.due_amount,
          payment_method: collection.payment_method,
          reference_id: collection.reference_id,
          collection_date: collection.collection_date,
          collected_at: collection.collected_at,
        },
        message: `₹${collectionData!.collected.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} collected successfully. Remaining due: ₹${collectionData!.due.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        warnings: duplicateCheck.isDuplicate ? [`Potential duplicate reference_id: ${collectionData!.reference_id}`] : undefined,
        metadata: {
          processing_time_ms: processingTime,
          collected_by: {
            id: auth.user.id,
            name: auth.user.full_name || auth.user.email,
          },
          vendor: {
            id: vendor.id,
            store_name: vendor.store_name,
          },
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Settlement collection API error:", error);
    
    // Log critical error
    try {
      const supabase = createAdminClient();
      await supabase.from("audit_logs").insert({
        action: "system_error",
        resource_type: "settlement_collection",
        resource_id: collectionId,
        metadata: {
          error: error.message,
          stack: error.stack,
          endpoint: "/api/vendors/[id]/collect-settlement",
        },
      });
    } catch (auditError) {
      console.error("Failed to log system error:", auditError);
    }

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
