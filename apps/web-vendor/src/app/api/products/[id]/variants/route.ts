/**
 * Product Variants API
 * GET /api/products/[id]/variants - List variants
 * POST /api/products/[id]/variants - Create variant
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function createAdminClient() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    return createClient(supabaseUrl, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
    });
}

async function getVendorId(supabase: ReturnType<typeof createAdminClient>, userId: string) {
    // First check vendor_members (for all team members including owner)
    const { data: membership, error: membershipError } = await supabase
        .from("vendor_members")
        .select("vendor_id")
        .eq("user_id", userId)
        .maybeSingle(); // Use maybeSingle() to avoid errors when no rows found

    if (membership && !membershipError) return membership.vendor_id;

    // Fallback: check if user is vendor owner directly (legacy support)
    const { data: vendor, error: vendorError } = await supabase
        .from("vendors")
        .select("id")
        .eq("user_id", userId)
        .maybeSingle(); // Use maybeSingle() to avoid errors when no rows found

    return vendor?.id || null;
}

interface RouteParams {
    params: Promise<{ id: string }>;
}

/**
 * Verify product ownership
 */
async function verifyProductOwnership(supabase: ReturnType<typeof createAdminClient>, productId: string, vendorId: string) {
    const { data } = await supabase.from("products").select("id").eq("id", productId).eq("vendor_id", vendorId).single();
    return !!data;
}

/**
 * Update product total stock from non-deleted variants
 */
async function updateProductStock(supabase: ReturnType<typeof createAdminClient>, productId: string) {
    const { data: variants } = await supabase
        .from("product_variants")
        .select("stock_quantity")
        .eq("product_id", productId)
        .eq("is_deleted", false);

    const totalStock = variants?.reduce((sum, v) => sum + (v.stock_quantity || 0), 0) || 0;

    await supabase.from("products").update({ total_stock: totalStock }).eq("id", productId);
}

/**
 * List variants for a product
 */
export async function GET(request: NextRequest, context: RouteParams) {
    try {
        const { id: productId } = await context.params;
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

        // Get vendor
        const vendorId = await getVendorId(supabase, user.id);
        if (!vendorId) {
            return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
        }

        // Verify product ownership
        const isOwner = await verifyProductOwnership(supabase, productId, vendorId);
        if (!isOwner) {
            return NextResponse.json({ error: "Product not found" }, { status: 404 });
        }

        // Fetch non-deleted variants
        const { data: variants, error } = await supabase
            .from("product_variants")
            .select("*")
            .eq("product_id", productId)
            .eq("is_deleted", false)
            .order("created_at", { ascending: true });

        if (error) {
            console.error("Variants fetch error:", error);
            return NextResponse.json({ error: "Failed to fetch variants" }, { status: 500 });
        }

        return NextResponse.json({ variants });
    } catch (error) {
        console.error("Get variants error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

/**
 * Create a new variant
 */
export async function POST(request: NextRequest, context: RouteParams) {
    try {
        const { id: productId } = await context.params;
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

        // Get vendor
        const vendorId = await getVendorId(supabase, user.id);
        if (!vendorId) {
            return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
        }

        // Verify product ownership
        const isOwner = await verifyProductOwnership(supabase, productId, vendorId);
        if (!isOwner) {
            return NextResponse.json({ error: "Product not found" }, { status: 404 });
        }

        // Parse body
        const body = await request.json();
        const {
            sku,
            name,
            size,
            color,
            style,
            material,
            price,
            compare_at_price,
            stock_quantity,
            is_available,
            image_url,
        } = body;

        // Validate price
        if (price === undefined || price < 0) {
            return NextResponse.json({ error: "Valid price is required" }, { status: 400 });
        }

        // Check SKU uniqueness if provided
        if (sku) {
            const { data: existingSku } = await supabase.from("product_variants").select("id").eq("sku", sku).single();

            if (existingSku) {
                return NextResponse.json({ error: "SKU already exists" }, { status: 400 });
            }
        }

        // Create variant
        const { data: variant, error: createError } = await supabase
            .from("product_variants")
            .insert({
                product_id: productId,
                sku: sku || null,
                name: name?.trim() || null,
                size: size || null,
                color: color || null,
                style: style || null,
                material: material || null,
                price: parseFloat(price),
                compare_at_price: compare_at_price ? parseFloat(compare_at_price) : null,
                stock_quantity: stock_quantity || 0,
                is_available: is_available ?? true,
                is_deleted: false,
                image_url: image_url || null,
            })
            .select()
            .single();

        if (createError) {
            console.error("Variant creation error:", createError);
            return NextResponse.json({ error: "Failed to create variant" }, { status: 500 });
        }

        // Update product total stock
        await updateProductStock(supabase, productId);

        return NextResponse.json({
            success: true,
            variant,
        });
    } catch (error) {
        console.error("Variant creation error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
