/**
 * Vendors API
 * POST /api/vendors - Create vendor
 * GET /api/vendors - List vendors
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";

// Indian states for validation
const INDIAN_STATES = [
    "Andhra Pradesh",
    "Arunachal Pradesh",
    "Assam",
    "Bihar",
    "Chhattisgarh",
    "Goa",
    "Gujarat",
    "Haryana",
    "Himachal Pradesh",
    "Jharkhand",
    "Karnataka",
    "Kerala",
    "Madhya Pradesh",
    "Maharashtra",
    "Manipur",
    "Meghalaya",
    "Mizoram",
    "Nagaland",
    "Odisha",
    "Punjab",
    "Rajasthan",
    "Sikkim",
    "Tamil Nadu",
    "Telangana",
    "Tripura",
    "Uttar Pradesh",
    "Uttarakhand",
    "West Bengal",
    "Delhi",
    "Jammu and Kashmir",
    "Ladakh",
];

export async function POST(request: NextRequest) {
    try {
        // Use admin client to bypass RLS
        const supabase = createAdminClient();

        // Get auth token from header
        const authHeader = request.headers.get("authorization");
        if (!authHeader?.startsWith("Bearer ")) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const token = authHeader.substring(7);

        // Verify the token
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser(token);
        if (authError || !user) {
            return NextResponse.json({ error: "Invalid token" }, { status: 401 });
        }

        // Verify admin role
        const { data: adminUser } = await supabase.from("users").select("role").eq("id", user.id).single();

        if (!adminUser || adminUser.role !== "admin") {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        // Get request data
        const data = await request.json();
        const { email, phone, password, ownerName, storeName, gstNumber, addressLine1, city, state, pincode } = data;

        // Validate required fields
        if (!email || !phone || !password || !ownerName || !storeName) {
            return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
        }

        // Validate password length
        if (password.length < 6) {
            return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
        }

        // Validate state if provided
        if (state && !INDIAN_STATES.includes(state)) {
            return NextResponse.json({ error: "Invalid state. Please select a valid Indian state." }, { status: 400 });
        }

        // Check if email already exists
        const { data: existingVendor } = await supabase
            .from("vendors")
            .select("id, email")
            .eq("email", email)
            .maybeSingle();

        if (existingVendor) {
            return NextResponse.json({ error: "A vendor with this email already exists" }, { status: 400 });
        }

        // Create auth user
        const { data: authData, error: createUserError } = await supabase.auth.admin.createUser({
            email,
            password,
            email_confirm: true,
        });

        if (createUserError || !authData.user) {
            console.error("Auth user creation error:", createUserError);
            return NextResponse.json(
                { error: createUserError?.message || "Failed to create user account" },
                { status: 500 }
            );
        }

        // Create user record
        const { error: userError } = await supabase.from("users").insert({
            id: authData.user.id,
            email,
            phone,
            full_name: ownerName,
            role: "vendor",
        });

        if (userError) {
            await supabase.auth.admin.deleteUser(authData.user.id);
            console.error("User record creation error:", userError);
            return NextResponse.json({ error: "Failed to create user record" }, { status: 500 });
        }

        // Generate store slug
        const storeSlug =
            storeName
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/(^-|-$)/g, "") +
            "-" +
            Date.now().toString(36);

        // Create vendor record - Active immediately (admin-created = auto-approved)
        const { data: vendor, error: vendorError } = await supabase
            .from("vendors")
            .insert({
                user_id: authData.user.id,
                store_name: storeName,
                store_slug: storeSlug,
                business_name: ownerName,
                email,
                phone,
                gst_number: gstNumber || null,
                address_line1: addressLine1 || null,
                city: city || null,
                state: state || null,
                pincode: pincode || null,
                status: "active", // Admin-created vendors are auto-approved
                approved_at: new Date().toISOString(),
                approved_by: user.id, // The admin who created this
            })
            .select()
            .single();

        if (vendorError) {
            await supabase.from("users").delete().eq("id", authData.user.id);
            await supabase.auth.admin.deleteUser(authData.user.id);
            console.error("Vendor record creation error:", vendorError);
            return NextResponse.json({ error: "Failed to create vendor record" }, { status: 500 });
        }

        // Create vendor_members entry with role "owner"
        const { error: memberError } = await supabase.from("vendor_members").insert({
            vendor_id: vendor.id,
            user_id: authData.user.id,
            role: "owner",
            permissions: {},
        });

        if (memberError) {
            // Rollback: delete vendor, user, and auth user
            await supabase.from("vendors").delete().eq("id", vendor.id);
            await supabase.from("users").delete().eq("id", authData.user.id);
            await supabase.auth.admin.deleteUser(authData.user.id);
            console.error("Vendor member creation error:", memberError);
            return NextResponse.json({ error: "Failed to create vendor member record" }, { status: 500 });
        }

        return NextResponse.json({
            success: true,
            vendor: { id: vendor.id, store_name: vendor.store_name },
        });
    } catch (error: any) {
        console.error("Vendor creation error:", error);
        return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
    }
}

export async function GET(request: NextRequest) {
    try {
        const supabase = createAdminClient();

        // Get auth token from header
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

        // Get query params
        const { searchParams } = new URL(request.url);
        const status = searchParams.get("status");
        const search = searchParams.get("search");
        const page = parseInt(searchParams.get("page") || "1");
        const limit = parseInt(searchParams.get("limit") || "10");

        // Build query
        let query = supabase.from("vendors").select("*", { count: "exact" }).order("created_at", { ascending: false });

        if (status) {
            query = query.eq("status", status);
        }

        if (search) {
            query = query.or(`store_name.ilike.%${search}%,business_name.ilike.%${search}%,email.ilike.%${search}%`);
        }

        // Pagination
        const from = (page - 1) * limit;
        const to = from + limit - 1;
        query = query.range(from, to);

        const { data: vendors, count, error } = await query;

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({
            vendors,
            total: count,
            page,
            limit,
            totalPages: Math.ceil((count || 0) / limit),
        });
    } catch (error: any) {
        return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
    }
}
