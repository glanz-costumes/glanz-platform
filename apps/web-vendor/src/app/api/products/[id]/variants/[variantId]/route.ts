/**
 * Single Variant API
 * PATCH /api/products/[id]/variants/[variantId] - Update variant
 * DELETE /api/products/[id]/variants/[variantId] - Delete variant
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
    params: Promise<{ id: string; variantId: string }>;
}

async function verifyProductOwnership(supabase: ReturnType<typeof createAdminClient>, productId: string, vendorId: string) {
    const { data } = await supabase.from("products").select("id").eq("id", productId).eq("vendor_id", vendorId).single();
    return !!data;
}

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
 * Update variant
 */
export async function PATCH(request: NextRequest, context: RouteParams) {
    try {
        const { id: productId, variantId } = await context.params;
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

        // Check variant exists and is not deleted
        const { data: existingVariant } = await supabase
            .from("product_variants")
            .select("id, sku")
            .eq("id", variantId)
            .eq("product_id", productId)
            .eq("is_deleted", false)
            .single();

        if (!existingVariant) {
            return NextResponse.json({ error: "Variant not found" }, { status: 404 });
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

        // Build updates
        const updates: Record<string, unknown> = {};

        if (sku !== undefined) {
            // Check SKU uniqueness if changed
            if (sku && sku !== existingVariant.sku) {
                const { data: existingSku } = await supabase
                    .from("product_variants")
                    .select("id")
                    .eq("sku", sku)
                    .neq("id", variantId)
                    .single();

                if (existingSku) {
                    return NextResponse.json({ error: "SKU already exists" }, { status: 400 });
                }
            }
            updates.sku = sku || null;
        }

        if (name !== undefined) updates.name = name?.trim() || null;
        if (size !== undefined) updates.size = size || null;
        if (color !== undefined) updates.color = color || null;
        if (style !== undefined) updates.style = style || null;
        if (material !== undefined) updates.material = material || null;
        if (price !== undefined) {
            if (price < 0) {
                return NextResponse.json({ error: "Price cannot be negative" }, { status: 400 });
            }
            updates.price = parseFloat(price);
        }
        if (compare_at_price !== undefined)
            updates.compare_at_price = compare_at_price ? parseFloat(compare_at_price) : null;
        if (stock_quantity !== undefined) updates.stock_quantity = stock_quantity;
        if (is_available !== undefined) updates.is_available = is_available;
        if (image_url !== undefined) updates.image_url = image_url || null;

        // Update variant
        const { data: variant, error: updateError } = await supabase
            .from("product_variants")
            .update(updates)
            .eq("id", variantId)
            .select()
            .single();

        if (updateError) {
            console.error("Variant update error:", updateError);
            return NextResponse.json({ error: "Failed to update variant" }, { status: 500 });
        }

        // Update product total stock if stock changed
        if (stock_quantity !== undefined) {
            await updateProductStock(supabase, productId);
        }

        return NextResponse.json({
            success: true,
            variant,
        });
    } catch (error) {
        console.error("Variant update error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

/**
 * Delete variant (soft delete - set is_deleted to true)
 */
export async function DELETE(request: NextRequest, context: RouteParams) {
    try {
        const { id: productId, variantId } = await context.params;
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

        // Soft delete variant
        const { error: deleteError } = await supabase
            .from("product_variants")
            .update({ is_deleted: true })
            .eq("id", variantId)
            .eq("product_id", productId);

        if (deleteError) {
            console.error("Variant delete error:", deleteError);
            return NextResponse.json({ error: "Failed to delete variant" }, { status: 500 });
        }

        // Update product total stock
        await updateProductStock(supabase, productId);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Variant delete error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
