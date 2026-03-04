/**
 * Single Product API
 * GET /api/products/[id] - Get product with variants
 * PATCH /api/products/[id] - Update product
 * DELETE /api/products/[id] - Delete product (soft delete by deactivating)
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { generateProductSlug, calculateTotalStock } from "@/domain/products";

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
                colors:product_colors(id, color_name, color_slug, images:product_color_images(id, image_url, sort_order)),
                sizes:product_sizes(id, size_name, sort_order),
                variants:product_variants(*)
            `
            )
            .eq("id", id)
            .eq("vendor_id", vendorId)
            .eq("is_deleted", false)
            .eq("colors.is_deleted", false)
            .eq("colors.images.is_deleted", false)
            .order("sort_order", { foreignTable: "product_colors.product_color_images", ascending: true })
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
            listing_mode,
            material,
            style,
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
            hsn_code,
            colors: inputColors,
            sizes: inputSizes,
            variants,
        } = body;

        // 1. Calculate stats and build product updates
        const updates: Record<string, unknown> = {
            updated_at: new Date().toISOString(),
        };

        if (name !== undefined) {
            updates.name = name.trim();
            if (name.trim() !== existingProduct.name) {
                const { data: existingSlugs } = await supabase
                    .from("products")
                    .select("slug")
                    .eq("vendor_id", vendorId)
                    .neq("id", id)
                    .like("slug", `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}%`);
                
                updates.slug = generateProductSlug(name, existingSlugs?.map(p => p.slug) || []);
            }
        }

        if (description !== undefined) updates.description = description?.trim() || null;
        if (short_description !== undefined) updates.short_description = short_description?.trim() || null;
        if (category_id !== undefined) updates.category_id = category_id || null;
        if (base_price !== undefined) updates.base_price = parseFloat(base_price);
        if (compare_at_price !== undefined) updates.compare_at_price = compare_at_price ? parseFloat(compare_at_price) : null;
        if (primary_image_url !== undefined) updates.primary_image_url = primary_image_url || null;
        if (image_urls !== undefined) updates.image_urls = image_urls || [];
        if (listing_mode !== undefined) updates.listing_mode = listing_mode;
        if (material !== undefined) updates.material = material || null;
        if (style !== undefined) updates.style = style || null;
        if (size_chart_url !== undefined) updates.size_chart_url = size_chart_url || null;
        if (size_chart_table !== undefined) updates.size_chart_table = size_chart_table || null;
        if (size_chart_columns !== undefined) updates.size_chart_columns = size_chart_columns || null;
        if (size_chart_guidelines !== undefined) updates.size_chart_guidelines = size_chart_guidelines?.trim() || null;
        if (gender !== undefined) updates.gender = gender || [];
        if (age_group !== undefined) updates.age_group = age_group || [];
        if (theme !== undefined) updates.theme = theme || [];
        if (tags !== undefined) updates.tags = tags || [];
        if (track_inventory !== undefined) updates.track_inventory = track_inventory;
        if (total_stock !== undefined) updates.total_stock = Math.max(0, Number(total_stock) || 0);
        if (low_stock_threshold !== undefined) updates.low_stock_threshold = low_stock_threshold || 5;
        if (is_active !== undefined) updates.is_active = is_active;
        if (is_featured !== undefined) updates.is_featured = is_featured;
        if (meta_title !== undefined) updates.meta_title = meta_title?.trim() || null;
        if (meta_description !== undefined) updates.meta_description = meta_description?.trim() || null;
        if (hsn_code !== undefined) updates.hsn_code = hsn_code?.trim() || null;

        // 2. Perform Product Update
        const { data: product, error: updateError } = await supabase
            .from("products")
            .update(updates)
            .eq("id", id)
            .eq("vendor_id", vendorId)
            .select()
            .single();

        if (updateError) {
            console.error("Product update error:", updateError);
            return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
        }

        // 3. Sync Colors
        const colorMap = new Map<string, string>();
        if (inputColors && Array.isArray(inputColors)) {
            // Get current colors to know what to delete
            const { data: existingColors } = await supabase
                .from("product_colors")
                .select("id, color_name")
                .eq("product_id", id)
                .eq("is_deleted", false);
            
            const inputColorNames = new Set(inputColors.map((c: any) => c.name.toLowerCase()));
            const colorsToDelete = existingColors?.filter(c => !inputColorNames.has(c.color_name.toLowerCase())) || [];
            
            if (colorsToDelete.length > 0) {
                await supabase
                    .from("product_colors")
                    .update({ is_deleted: true, deleted_at: new Date().toISOString() })
                    .in("id", colorsToDelete.map(c => c.id));
                
                // Also soft delete images for these colors
                await supabase
                    .from("product_color_images")
                    .update({ is_deleted: true, deleted_at: new Date().toISOString() })
                    .in("color_id", colorsToDelete.map(c => c.id));
            }

            for (const c of inputColors) {
                const colorSlug = c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
                const { data: colorRow } = await supabase
                    .from("product_colors")
                    .upsert({ 
                        product_id: id, 
                        color_name: c.name, 
                        color_slug: colorSlug,
                        is_deleted: false 
                    }, { onConflict: "product_id, color_slug" })
                    .select()
                    .single();
                
                if (colorRow) {
                    colorMap.set(c.name.toLowerCase(), colorRow.id);
                    
                    // Sync color images (Hard delete existing ones for this color first to prevent bloat)
                    await supabase
                        .from("product_color_images")
                        .delete()
                        .eq("color_id", colorRow.id);

                    if (c.images && Array.isArray(c.images)) {
                        const imgRecords = c.images.slice(0, 5).map((url: string, i: number) => ({
                            color_id: colorRow.id,
                            image_url: url,
                            sort_order: i,
                            is_deleted: false
                        }));
                        await supabase.from("product_color_images").insert(imgRecords);
                    }
                }
            }
        }

        // 4. Sync Sizes
        const sizeMap = new Map<string, string>();
        if (inputSizes && Array.isArray(inputSizes)) {
            await supabase.from("product_sizes").delete().eq("product_id", id);
            const sizeRecords = inputSizes.map((s, i) => ({
                product_id: id,
                size_name: s.name,
                sort_order: i
            }));
            const { data: sizeRows } = await supabase.from("product_sizes").insert(sizeRecords).select();
            sizeRows?.forEach(row => sizeMap.set(row.size_name.toLowerCase(), row.id));
        }

        // 5. Sync Variants
        if (variants && Array.isArray(variants)) {
            // For updates, we can use UPSERT if we have variant IDs
            // But if they are new, we need to insert.
            // A common strategy: soft delete all existing variants NOT in the new list, and upsert others.
            
            const activeVariantIds = variants.map(v => v.id).filter(Boolean);
            if (activeVariantIds.length > 0) {
                // Soft delete (or just mark as deleted) existing variants not in the list
                await supabase
                    .from("product_variants")
                    .update({ is_deleted: true })
                    .eq("product_id", id)
                    .not("id", "in", `(${activeVariantIds.join(",")})`);
            } else if (variants.length === 0) {
                // If variants are cleared, soft delete all
                await supabase.from("product_variants").update({ is_deleted: true }).eq("product_id", id);
            }

            for (const v of variants) {
                const variantData = {
                    product_id: id,
                    color_id: v.color ? colorMap.get(v.color.toLowerCase()) : null,
                    size_id: v.size ? sizeMap.get(v.size.toLowerCase()) : null,
                    color: v.color || null,
                    size: v.size || null,
                    material: v.material || null,
                    style: v.style || null,
                    sku: v.sku || null,
                    name: v.name || "Variant",
                    price: parseFloat(v.price || base_price || product.base_price),
                    compare_at_price: v.compare_at_price ? parseFloat(v.compare_at_price) : null,
                    stock_quantity: v.stock_quantity || 0,
                    is_available: v.is_available ?? true,
                    image_url: v.image_url || null,
                    is_deleted: false,
                };

                if (v.id && !v.isNew) {
                    await supabase.from("product_variants").update(variantData).eq("id", v.id);
                } else {
                    await supabase.from("product_variants").insert(variantData);
                }
            }
        }

        // Refetch complete product to return
        const { data: finalProduct } = await supabase
            .from("products")
            .select(`
                *,
                category:categories(id, name, slug),
                colors:product_colors(id, color_name, color_slug, images:product_color_images(id, image_url, sort_order)),
                sizes:product_sizes(id, size_name, sort_order),
                variants:product_variants(*)
            `)
            .eq("id", id)
            .eq("colors.is_deleted", false)
            .eq("colors.images.is_deleted", false)
            .order("sort_order", { foreignTable: "product_colors.product_color_images", ascending: true })
            .single();

        if (!finalProduct) {
            return NextResponse.json({ error: "Product not found after update" }, { status: 404 });
        }

        return NextResponse.json({
            success: true,
            product: {
                ...finalProduct,
                variants: finalProduct.variants?.filter((v: any) => !v.is_deleted) || [],
            },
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
        const { error: softDeleteError } = await supabase
            .from("products")
            .update({ 
                is_deleted: true,
                deleted_at: new Date().toISOString(),
                is_active: false
            })
            .eq("id", id)
            .eq("vendor_id", vendorId);

        if (softDeleteError) {
            console.error("Product soft delete error:", softDeleteError);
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
