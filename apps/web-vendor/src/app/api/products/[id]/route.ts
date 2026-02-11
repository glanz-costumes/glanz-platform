/**
 * Single Product API
 * GET /api/products/[id] - Get product with variants
 * PATCH /api/products/[id] - Update product
 * DELETE /api/products/[id] - Delete product (soft delete by deactivating)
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
 * Get single product with variants
 */
export async function GET(request: NextRequest, context: RouteParams) {
    try {
        const { id } = await context.params;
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
            console.error("Auth error:", authError);
            return NextResponse.json({ error: "Invalid token" }, { status: 401 });
        }

        // Get vendor
        const vendorId = await getVendorId(supabase, user.id);
        if (!vendorId) {
            console.error("Vendor not found for user:", user.id);
            return NextResponse.json({ error: "Vendor not found. Please ensure you are associated with a vendor account." }, { status: 404 });
        }

        // Fetch product (exclude deleted)
        const { data: product, error } = await supabase
            .from("products")
            .select(
                `
                *,
                category:categories(id, name, slug),
                variants:product_variants(*)
            `
            )
            .eq("id", id)
            .eq("vendor_id", vendorId)
            .eq("is_deleted", false)
            .single();

        if (error) {
            console.error("Get product error:", error);
            if (error.code === "PGRST116") {
                return NextResponse.json({ error: "Product not found" }, { status: 404 });
            }
            return NextResponse.json({ error: "Failed to fetch product" }, { status: 500 });
        }

        if (!product) {
            return NextResponse.json({ error: "Product not found" }, { status: 404 });
        }

        // Filter out soft-deleted variants
        const filteredProduct = {
            ...product,
            variants: product.variants?.filter((v: { is_deleted?: boolean }) => !v.is_deleted) || [],
        };

        return NextResponse.json({ product: filteredProduct });
    } catch (error) {
        console.error("Get product error:", error);
        if (error instanceof Error) {
            console.error("Error message:", error.message);
            console.error("Error stack:", error.stack);
        }
        return NextResponse.json({ 
            error: "Internal server error",
            details: error instanceof Error ? error.message : "Unknown error"
        }, { status: 500 });
    }
}

/**
 * Update product
 */
export async function PATCH(request: NextRequest, context: RouteParams) {
    try {
        const { id } = await context.params;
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
            console.error("Auth error:", authError);
            return NextResponse.json({ error: "Invalid token" }, { status: 401 });
        }

        // Get vendor
        const vendorId = await getVendorId(supabase, user.id);
        if (!vendorId) {
            console.error("Vendor not found for user:", user.id);
            return NextResponse.json({ error: "Vendor not found. Please ensure you are associated with a vendor account." }, { status: 404 });
        }

        // Verify product ownership and not deleted
        const { data: existingProduct, error: checkError } = await supabase
            .from("products")
            .select("id, slug, name")
            .eq("id", id)
            .eq("vendor_id", vendorId)
            .eq("is_deleted", false)
            .single();

        if (checkError || !existingProduct) {
            return NextResponse.json({ error: "Product not found or access denied" }, { status: 404 });
        }

        // Parse body
        const body = await request.json();
        const {
            name,
            description,
            short_description,
            category_id,
            base_price,
            compare_at_price,
            primary_image_url,
            image_urls,
            size_chart_url,
            size_chart_table,
            size_chart_columns,
            size_chart_guidelines,
            gender,
            age_group,
            theme,
            tags,
            track_inventory,
            total_stock,
            low_stock_threshold,
            is_active,
            is_featured,
            meta_title,
            meta_description,
        } = body;

        // Build update object
        const updates: Record<string, unknown> = {};

        if (name !== undefined) {
            if (!name.trim()) {
                return NextResponse.json({ error: "Product name cannot be empty" }, { status: 400 });
            }
            updates.name = name.trim();

            // Update slug if name changed
            if (name.trim() !== existingProduct.name) {
                const baseSlug = name
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/(^-|-$)/g, "");

                const { data: existingSlugs } = await supabase
                    .from("products")
                    .select("slug")
                    .eq("vendor_id", vendorId)
                    .neq("id", id)
                    .like("slug", `${baseSlug}%`);

                let slug = baseSlug;
                if (existingSlugs && existingSlugs.length > 0) {
                    const existingSet = new Set(existingSlugs.map((p) => p.slug));
                    if (existingSet.has(baseSlug)) {
                        let counter = 1;
                        while (existingSet.has(`${baseSlug}-${counter}`)) {
                            counter++;
                        }
                        slug = `${baseSlug}-${counter}`;
                    }
                }
                updates.slug = slug;
            }
        }

        if (description !== undefined) updates.description = description?.trim() || null;
        if (short_description !== undefined) updates.short_description = short_description?.trim() || null;
        if (category_id !== undefined) updates.category_id = category_id || null;
        if (base_price !== undefined) {
            if (base_price < 0) {
                return NextResponse.json({ error: "Price cannot be negative" }, { status: 400 });
            }
            updates.base_price = parseFloat(base_price);
        }
        if (compare_at_price !== undefined)
            updates.compare_at_price = compare_at_price ? parseFloat(compare_at_price) : null;
        if (primary_image_url !== undefined) updates.primary_image_url = primary_image_url || null;
        if (image_urls !== undefined) updates.image_urls = image_urls || [];
        if (size_chart_url !== undefined) updates.size_chart_url = size_chart_url || null;
        if (size_chart_table !== undefined) updates.size_chart_table = size_chart_table || null;
        if (size_chart_columns !== undefined) updates.size_chart_columns = size_chart_columns || null;
        if (size_chart_guidelines !== undefined) updates.size_chart_guidelines = size_chart_guidelines?.trim() || null;
        if (gender !== undefined) updates.gender = gender || [];
        if (age_group !== undefined) updates.age_group = age_group || [];
        if (theme !== undefined) updates.theme = theme || [];
        if (tags !== undefined) updates.tags = tags || [];
        if (track_inventory !== undefined) updates.track_inventory = track_inventory;
        if (total_stock !== undefined) updates.total_stock = total_stock;
        if (low_stock_threshold !== undefined) updates.low_stock_threshold = low_stock_threshold;
        if (is_active !== undefined) updates.is_active = is_active;
        if (is_featured !== undefined) updates.is_featured = is_featured;
        if (meta_title !== undefined) updates.meta_title = meta_title?.trim() || null;
        if (meta_description !== undefined) updates.meta_description = meta_description?.trim() || null;

        // Add updated_at timestamp
        updates.updated_at = new Date().toISOString();

        // Update product
        const { data: product, error: updateError } = await supabase
            .from("products")
            .update(updates)
            .eq("id", id)
            .eq("vendor_id", vendorId)
            .eq("is_deleted", false)
            .select(
                `
                *,
                category:categories(id, name, slug),
                variants:product_variants(*)
            `
            )
            .single();

        if (updateError) {
            console.error("Product update error:", updateError);
            return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
        }

        return NextResponse.json({
            success: true,
            product,
        });
    } catch (error) {
        console.error("Product update error:", error);
        if (error instanceof Error) {
            console.error("Error message:", error.message);
            console.error("Error stack:", error.stack);
        }
        return NextResponse.json({ 
            error: "Internal server error",
            details: error instanceof Error ? error.message : "Unknown error"
        }, { status: 500 });
    }
}

/**
 * Delete product (soft delete - set is_deleted to true)
 */
export async function DELETE(request: NextRequest, context: RouteParams) {
    try {
        const { id } = await context.params;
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
            console.error("Auth error:", authError);
            return NextResponse.json({ error: "Invalid token" }, { status: 401 });
        }

        // Get vendor
        const vendorId = await getVendorId(supabase, user.id);
        if (!vendorId) {
            console.error("Vendor not found for user:", user.id);
            return NextResponse.json({ error: "Vendor not found. Please ensure you are associated with a vendor account." }, { status: 404 });
        }

        // Verify product exists and ownership before deleting
        const { data: existingProduct, error: checkError } = await supabase
            .from("products")
            .select("id, vendor_id")
            .eq("id", id)
            .eq("vendor_id", vendorId)
            .eq("is_deleted", false)
            .single();

        if (checkError || !existingProduct) {
            return NextResponse.json({ error: "Product not found or access denied" }, { status: 404 });
        }

        // Soft delete the product
        const { error: deleteError } = await supabase
            .from("products")
            .update({ is_deleted: true, updated_at: new Date().toISOString() })
            .eq("id", id)
            .eq("vendor_id", vendorId);

        if (deleteError) {
            console.error("Product delete error:", deleteError);
            return NextResponse.json({ error: "Failed to delete product" }, { status: 500 });
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Product delete error:", error);
        if (error instanceof Error) {
            console.error("Error message:", error.message);
            console.error("Error stack:", error.stack);
        }
        return NextResponse.json({ 
            error: "Internal server error",
            details: error instanceof Error ? error.message : "Unknown error"
        }, { status: 500 });
    }
}
