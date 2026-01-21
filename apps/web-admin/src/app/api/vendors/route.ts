/**
 * Vendors API
 * POST /api/vendors - Create vendor
 * GET /api/vendors - List vendors
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";
import { getCachedAdmin } from "@/lib/auth-cache";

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

        // Update user record
        // NOTE:
        // - A database trigger (public.handle_new_user) already auto-creates a users row
        //   whenever an auth user is created.
        // - Trying to insert again here causes a unique/PK conflict and results in:
        //   "Failed to create user record".
        // - Instead, we update the existing row to set the correct vendor details.
        const { error: userError } = await supabase
            .from("users")
            .update({
                email,
                phone,
                full_name: ownerName,
                role: "vendor",
                updated_at: new Date().toISOString(),
            })
            .eq("id", authData.user.id);

        if (userError) {
            // Roll back auth user if we couldn't sync the profile
            await supabase.auth.admin.deleteUser(authData.user.id);
            console.error("User record update error:", userError);
            return NextResponse.json(
                { error: "Failed to create user record" },
                { status: 500 },
            );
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
    const startTime = performance.now();
    try {
        const supabase = createAdminClient();

        // Get auth token from header
        const authHeader = request.headers.get("authorization");
        if (!authHeader?.startsWith("Bearer ")) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Use cached auth verification (60s TTL)
        const auth = await getCachedAdmin(request, supabase);
        if ("error" in auth) {
            return NextResponse.json({ error: auth.error }, { status: auth.status });
        }
        const user = auth.user;

        // Get query params
        const { searchParams } = new URL(request.url);
        const status = searchParams.get("status");
        const search = searchParams.get("search");
        const limit = parseInt(searchParams.get("limit") || "10", 10);
        const page = parseInt(searchParams.get("page") || "1", 10);
        
        // Keyset pagination cursor
        const cursorCreatedAt = searchParams.get("cursorCreatedAt");
        const cursorId = searchParams.get("cursorId");

        // Build query - select only essential columns for list view
        let query = supabase
            .from("vendors")
            .select("id, store_name, business_name, email, phone, status, subscription_plan, created_at, updated_at")
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .limit(limit + 1); // Fetch one extra to check if there's a next page

        if (status) {
            query = query.eq("status", status);
        }

        if (search) {
            query = query.or(`store_name.ilike.%${search}%,business_name.ilike.%${search}%,email.ilike.%${search}%`);
        }

        // Keyset pagination
        if (cursorCreatedAt && cursorId) {
            query = query.lt("created_at", cursorCreatedAt);
        } else if (page > 1) {
            // Fallback: use OFFSET for backward compatibility
            const offset = (page - 1) * limit;
            query = query.range(offset, offset + limit - 1);
        }

        const queryStartTime = performance.now();
        const { data: vendors, error } = await query;
        const queryEndTime = performance.now();

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        // Post-process for keyset pagination
        let vendorsToProcess = vendors || [];
        if (cursorCreatedAt && cursorId) {
            vendorsToProcess = vendorsToProcess.filter((v: any) => 
                !(v.created_at === cursorCreatedAt && v.id === cursorId)
            );
        }

        // Check if there's a next page
        const hasNextPage = vendorsToProcess.length > limit;
        const vendorsToReturn = hasNextPage ? vendorsToProcess.slice(0, limit) : vendorsToProcess;

        // Get last vendor for cursor
        const lastVendor = vendorsToReturn[vendorsToReturn.length - 1];
        const nextCursor = lastVendor ? {
            created_at: lastVendor.created_at,
            id: lastVendor.id,
        } : null;

        // Get approximate count (fast, uses table stats when no filters)
        let total = 0;
        try {
            if (!status && !search) {
                // For unfiltered queries, estimate based on returned data
                // In production, you could cache this count with TTL
                total = hasNextPage ? (page * limit) + 1 : (page - 1) * limit + vendorsToReturn.length;
            } else {
                // For filtered queries, do actual count (with indexes it's fast)
                let countQuery = supabase.from("vendors").select("*", { count: "exact", head: true });
                if (status) countQuery = countQuery.eq("status", status);
                if (search) {
                    countQuery = countQuery.or(`store_name.ilike.%${search}%,business_name.ilike.%${search}%,email.ilike.%${search}%`);
                }
                const { count } = await countQuery;
                total = count || 0;
            }
        } catch (countError) {
            console.warn("Count query failed, using estimate:", countError);
            total = hasNextPage ? (page * limit) + 1 : (page - 1) * limit + vendorsToReturn.length;
        }

        const endTime = performance.now();
        const queryTime = queryEndTime - queryStartTime;
        const totalTime = endTime - startTime;

        // Log performance metrics
        console.log(`[Vendors API] Query: ${queryTime.toFixed(2)}ms, Total: ${totalTime.toFixed(2)}ms, Rows: ${vendorsToReturn.length}`);

        return NextResponse.json({
            vendors: vendorsToReturn,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
            hasNextPage,
            nextCursor,
            // Performance metrics (remove in production)
            _performance: {
                queryTime: queryTime.toFixed(2),
                totalTime: totalTime.toFixed(2),
                rowsReturned: vendorsToReturn.length,
            },
        });
    } catch (error: any) {
        return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
    }
}
