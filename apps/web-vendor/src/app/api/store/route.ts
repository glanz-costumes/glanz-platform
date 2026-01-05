/**
 * Store API - Vendor Store Management
 * GET /api/store - Get vendor's store profile
 * PUT /api/store - Update vendor's store profile
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Validation regex patterns
const PHONE_REGEX = /^(\+91[\-\s]?)?0?[6-9]\d{9}$/;
const PINCODE_REGEX = /^[1-9][0-9]{5}$/;
const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Allowed fields for update
const ALLOWED_UPDATE_FIELDS = [
    "store_name",
    "description",
    "business_name",
    "gst_number",
    "pan_number",
    "email",
    "phone",
    "alternate_phone",
    "address_line1",
    "address_line2",
    "city",
    "state",
    "pincode",
    "country",
    "bank_account_number",
    "bank_ifsc_code",
    "bank_account_holder_name",
    "bank_name",
];

// Create admin client for server-side operations
function createAdminClient() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    return createClient(supabaseUrl, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
    });
}

/**
 * Get vendor ID from authenticated user
 */
async function getVendorId(supabase: ReturnType<typeof createAdminClient>, userId: string) {
    // First check if user is vendor owner
    const { data: vendor } = await supabase.from("vendors").select("id").eq("user_id", userId).single();
    if (vendor) return vendor.id;

    // Check vendor_members (for team members)
    const { data: membership } = await supabase.from("vendor_members").select("vendor_id").eq("user_id", userId).single();
    return membership?.vendor_id || null;
}

/**
 * Validate update data
 */
function validateUpdateData(data: Record<string, unknown>): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Validate store_name
    if (data.store_name !== undefined) {
        const storeName = String(data.store_name).trim();
        if (storeName.length < 3) {
            errors.push("Store name must be at least 3 characters");
        }
        if (storeName.length > 100) {
            errors.push("Store name must not exceed 100 characters");
        }
    }

    // Validate email
    if (data.email && !EMAIL_REGEX.test(String(data.email).trim())) {
        errors.push("Invalid email address format");
    }

    // Validate phone
    if (data.phone && !PHONE_REGEX.test(String(data.phone).trim())) {
        errors.push("Invalid phone number format (use Indian mobile format)");
    }

    // Validate alternate_phone
    if (data.alternate_phone && !PHONE_REGEX.test(String(data.alternate_phone).trim())) {
        errors.push("Invalid alternate phone number format");
    }

    // Validate GST number
    if (data.gst_number && !GST_REGEX.test(String(data.gst_number).trim().toUpperCase())) {
        errors.push("Invalid GST number format (e.g., 29ABCDE1234F1Z5)");
    }

    // Validate PAN number
    if (data.pan_number && !PAN_REGEX.test(String(data.pan_number).trim().toUpperCase())) {
        errors.push("Invalid PAN number format (e.g., ABCDE1234F)");
    }

    // Validate Pincode
    if (data.pincode && !PINCODE_REGEX.test(String(data.pincode).trim())) {
        errors.push("Invalid pincode format (6 digits)");
    }

    // Validate IFSC code
    if (data.bank_ifsc_code && !IFSC_REGEX.test(String(data.bank_ifsc_code).trim().toUpperCase())) {
        errors.push("Invalid IFSC code format (e.g., SBIN0001234)");
    }

    return { valid: errors.length === 0, errors };
}

/**
 * GET /api/store - Get vendor's store profile
 */
export async function GET(request: NextRequest) {
    try {
        const supabase = createAdminClient();

        // Auth check
        const authHeader = request.headers.get("authorization");
        if (!authHeader?.startsWith("Bearer ")) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const token = authHeader.substring(7);
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser(token);

        if (authError || !user) {
            return NextResponse.json({ error: "Invalid token" }, { status: 401 });
        }

        // Get vendor ID
        const vendorId = await getVendorId(supabase, user.id);
        if (!vendorId) {
            return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
        }

        // Fetch vendor data
        const { data: vendor, error: vendorError } = await supabase
            .from("vendors")
            .select(
                `
                id,
                store_name,
                store_slug,
                description,
                logo_url,
                banner_url,
                business_name,
                gst_number,
                pan_number,
                email,
                phone,
                alternate_phone,
                address_line1,
                address_line2,
                city,
                state,
                pincode,
                country,
                bank_account_number,
                bank_ifsc_code,
                bank_account_holder_name,
                bank_name,
                status,
                created_at,
                updated_at
            `
            )
            .eq("id", vendorId)
            .single();

        if (vendorError || !vendor) {
            console.error("Vendor fetch error:", vendorError);
            return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
        }

        return NextResponse.json({ vendor });
    } catch (error) {
        console.error("Store API GET error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

/**
 * PUT /api/store - Update vendor's store profile
 */
export async function PUT(request: NextRequest) {
    try {
        const supabase = createAdminClient();

        // Auth check
        const authHeader = request.headers.get("authorization");
        if (!authHeader?.startsWith("Bearer ")) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const token = authHeader.substring(7);
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser(token);

        if (authError || !user) {
            return NextResponse.json({ error: "Invalid token" }, { status: 401 });
        }

        // Get vendor ID
        const vendorId = await getVendorId(supabase, user.id);
        if (!vendorId) {
            return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
        }

        // Parse body
        const body = await request.json();

        // Filter to allowed fields only
        const updates: Record<string, unknown> = {};
        for (const field of ALLOWED_UPDATE_FIELDS) {
            if (body[field] !== undefined) {
                updates[field] = body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return NextResponse.json({ error: "No valid fields provided for update" }, { status: 400 });
        }

        // Validate update data
        const validation = validateUpdateData(updates);
        if (!validation.valid) {
            return NextResponse.json({ error: "Validation failed", details: validation.errors }, { status: 400 });
        }

        // Update vendor
        const { data: updatedVendor, error: updateError } = await supabase
            .from("vendors")
            .update(updates)
            .eq("id", vendorId)
            .select()
            .single();

        if (updateError) {
            console.error("Vendor update error:", updateError);
            return NextResponse.json({ error: "Failed to update store profile" }, { status: 500 });
        }

        return NextResponse.json({
            success: true,
            vendor: updatedVendor,
        });
    } catch (error) {
        console.error("Store API PUT error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
