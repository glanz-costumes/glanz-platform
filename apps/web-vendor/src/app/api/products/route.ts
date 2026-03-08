/**
 * Products API
 * GET /api/products - List vendor's products
 * POST /api/products - Create new product
 */

import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAuthenticatedUser, getVendorId } from "@/lib/api/auth";
import { generateProductSlug, calculateTotalStock } from "@/domain/products";

/**
 * List vendor's products with filters
 */
export async function GET(request: NextRequest) {
    try {
        // Auth check and get vendor
        const { user, supabase } = await getAuthenticatedUser(request);
        const vendorId = await getVendorId(supabase, user.id);
        
        if (!vendorId) {
            return NextResponse.json(
                { error: "Vendor not found. Please ensure you are associated with a vendor account." },
                { status: 404 }
            );
        }

        // Parse query params
        const { searchParams } = new URL(request.url);
        const search = searchParams.get("search");
        const categoryId = searchParams.get("category_id");
        const isActive = searchParams.get("is_active");
        const listingMode = searchParams.get("listing_mode");
        const sortBy = searchParams.get("sort") || "newest";
        const page = parseInt(searchParams.get("page") || "1");
        const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 100);

        // Slim select for list: include size chart and variant details for order creation
        // Also include colors and color images for thumbnail fallback
        const listSelect = `
            id, name, slug, primary_image_url, base_price, compare_at_price, is_active,
            total_stock, track_inventory, low_stock_threshold, created_at, updated_at, category_id,
            short_description, description, listing_mode, material, style, hsn_code,
            size_chart_url, size_chart_table, size_chart_columns, size_chart_guidelines,
            category:categories(id, name, slug),
            variants:product_variants(id, name, size, color, material, style, sku, image_url, price, stock_quantity, is_available, is_deleted),
            colors:product_colors(id, color_name, images:product_color_images(id, image_url, sort_order))
        `;
        let query = supabase
            .from("products")
            .select(listSelect, { count: "exact" })
            .eq("vendor_id", vendorId)
            .eq("is_deleted", false);

        // Sorting logic
        if (sortBy === "price_asc") {
            query = query.order("base_price", { ascending: true });
        } else if (sortBy === "price_desc") {
            query = query.order("base_price", { ascending: false });
        } else if (sortBy === "name_asc") {
            query = query.order("name", { ascending: true });
        } else {
            query = query.order("created_at", { ascending: false });
        }

        if (search) {
            query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`);
        }

        if (categoryId) {
            query = query.eq("category_id", categoryId);
        }

        if (isActive !== null && isActive !== "") {
            query = query.eq("is_active", isActive === "true");
        }

        if (listingMode) {
            query = query.eq("listing_mode", listingMode);
        }

        // Pagination
        const from = (page - 1) * limit;
        query = query.range(from, from + limit - 1);

        const { data: products, count, error } = await query;

        if (error) {
            console.error("Products fetch error:", error);
            return NextResponse.json({ 
                error: "Failed to fetch products",
                details: error.message 
            }, { status: 500 });
        }

        // Filter out soft-deleted variants from each product
        const filteredProducts = products?.map((product) => ({
            ...product,
            variants: product.variants?.filter((v: { is_deleted?: boolean }) => !v.is_deleted) || [],
        }));

        const response = NextResponse.json({
            products: filteredProducts,
            total: count,
            page,
            limit,
            totalPages: Math.ceil((count || 0) / limit),
        });
        
        return response;
    } catch (error) {
        console.error("Products API error:", error);
        // Log the full error details for debugging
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
 * Create a new product
 */
export async function POST(request: NextRequest) {
    try {
        // Auth check and get vendor
        const { user, supabase } = await getAuthenticatedUser(request);
        const vendorId = await getVendorId(supabase, user.id);
        
        if (!vendorId) {
            return NextResponse.json(
                { error: "Vendor not found. Please ensure you are associated with a vendor account." },
                { status: 404 }
            );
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
            meta_title,
            meta_description,
            hsn_code,
            colors: inputColors, // Array of {name, images}
            sizes: inputSizes,   // Array of {name}
            variants, // Array of variant objects
        } = body;

        // Validate required fields
        if (!name?.trim()) {
            return NextResponse.json({ error: "Product name is required" }, { status: 400 });
        }

        if (base_price === undefined || base_price < 0) {
            return NextResponse.json({ error: "Valid base price is required" }, { status: 400 });
        }

        // Generate unique slug
        const { data: existingSlugs } = await supabase
            .from("products")
            .select("slug")
            .eq("vendor_id", vendorId)
            .like("slug", `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}%`);

        const slug = generateProductSlug(
            name,
            existingSlugs?.map((p) => p.slug) || []
        );

        // Calculate total stock from variants when available, otherwise use provided base stock
        const totalStock =
            variants && Array.isArray(variants) && variants.length > 0
                ? calculateTotalStock(variants)
                : Math.max(0, Number(total_stock) || 0);

        // Create product
        const { data: product, error: productError } = await supabase
            .from("products")
            .insert({
                vendor_id: vendorId,
                name: name.trim(),
                slug,
                description: description?.trim() || null,
                short_description: short_description?.trim() || null,
                category_id: category_id || null,
                base_price: parseFloat(base_price),
                compare_at_price: compare_at_price ? parseFloat(compare_at_price) : null,
                primary_image_url: primary_image_url || null,
                image_urls: image_urls || [],
                listing_mode: listing_mode || "single",
                material,
                style,
                size_chart_url,
                size_chart_table,
                size_chart_columns,
                size_chart_guidelines: size_chart_guidelines?.trim() || null,
                gender: gender || [],
                age_group: age_group || [],
                theme: theme || [],
                tags: tags || [],
                track_inventory: track_inventory ?? true,
                total_stock: totalStock,
                low_stock_threshold: low_stock_threshold || 5,
                is_active: is_active ?? true,
                is_deleted: false,
                meta_title: meta_title?.trim() || null,
                meta_description: meta_description?.trim() || null,
                hsn_code: hsn_code?.trim() || null,
            })
            .select()
            .single();

        if (productError) {
            console.error("Product creation error:", productError);
            return NextResponse.json({ 
                error: "Failed to create product",
                details: productError.message 
            }, { status: 500 });
        }

        // Create colors and sizes first to get IDs
        const colorMap = new Map<string, string>();
        const sizeMap = new Map<string, string>();

        if (inputColors && Array.isArray(inputColors)) {
            for (const c of inputColors) {
                const slug = c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
                const { data: colorRow } = await supabase
                    .from("product_colors")
                    .insert({ product_id: product.id, color_name: c.name, color_slug: slug })
                    .select()
                    .single();
                
                if (colorRow) {
                    colorMap.set(c.name.toLowerCase(), colorRow.id);
                    if (c.images && Array.isArray(c.images)) {
                        const imgRecords = c.images.slice(0, 5).map((url: string, i: number) => ({
                            color_id: colorRow.id,
                            image_url: url,
                            sort_order: i
                        }));
                        await supabase.from("product_color_images").insert(imgRecords);
                    }
                }
            }
        }

        if (inputSizes && Array.isArray(inputSizes)) {
            const sizeRecords = inputSizes.map((s, i) => ({
                product_id: product.id,
                size_name: s.name,
                sort_order: i
            }));
            const { data: sizeRows } = await supabase.from("product_sizes").insert(sizeRecords).select();
            sizeRows?.forEach(row => sizeMap.set(row.size_name.toLowerCase(), row.id));
        }

        // Create variants with mapped IDs
        if (variants && Array.isArray(variants) && variants.length > 0) {
            const variantRecords = variants.map((v, index) => ({
                product_id: product.id,
                color_id: v.color ? colorMap.get(v.color.toLowerCase()) : null,
                size_id: v.size ? sizeMap.get(v.size.toLowerCase()) : null,
                color: v.color || null,
                size: v.size || null,
                material: v.material || null,
                style: v.style || null,
                sku: v.sku || null,
                name: v.name || `Variant ${index + 1}`,
                price: parseFloat(v.price || base_price),
                compare_at_price: v.compare_at_price ? parseFloat(v.compare_at_price) : null,
                stock_quantity: v.stock_quantity || 0,
                is_available: v.is_available ?? true,
                image_url: v.image_url || null,
            }));

            const { data: createdVariants, error: variantsError } = await supabase
                .from("product_variants")
                .insert(variantRecords)
                .select();

            if (variantsError) {
                console.error("Variants creation error:", variantsError);
            } else if (createdVariants && createdVariants.length > 0 && (track_inventory ?? true)) {
                // Record initial stock in inventory_logs
                const logRecords = createdVariants
                    .filter(v => v.stock_quantity > 0)
                    .map(v => ({
                        vendor_id: vendorId,
                        product_id: product.id,
                        variant_id: v.id,
                        change_amount: v.stock_quantity,
                        new_quantity: v.stock_quantity,
                        change_type: "initial",
                        reason: "Initial product creation"
                    }));
                
                if (logRecords.length > 0) {
                    await supabase.from("inventory_logs").insert(logRecords);
                }
            }
        }

        // Fetch complete product with variants
        const { data: completeProduct } = await supabase
            .from("products")
            .select(
                `
                *,
                category:categories(id, name, slug),
                variants:product_variants(*)
            `
            )
            .eq("id", product.id)
            .single();

        // Revalidate the products list page
        revalidatePath("/dashboard/products");

        return NextResponse.json({
            success: true,
            product: completeProduct || product,
        });
    } catch (error) {
        console.error("Product creation error:", error);
        // Log the full error details for debugging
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
