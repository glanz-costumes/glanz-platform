/**
 * Products API
 * GET /api/products - List vendor's products
 * POST /api/products - Create new product
 */

import { NextRequest, NextResponse } from "next/server";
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
        const page = parseInt(searchParams.get("page") || "1");
        const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 100);

        // Slim select for list: include size chart and variant details for order creation
        const listSelect = `
            id, name, slug, primary_image_url, base_price, compare_at_price, is_active,
            total_stock, track_inventory, low_stock_threshold, created_at, updated_at, category_id,
            short_description, description,
            size_chart_url, size_chart_table, size_chart_columns, size_chart_guidelines,
            category:categories(id, name, slug),
            variants:product_variants(id, name, size, color, material, style, sku, image_url, price, stock_quantity, is_available, is_deleted)
        `;
        let query = supabase
            .from("products")
            .select(listSelect, { count: "exact" })
            .eq("vendor_id", vendorId)
            .eq("is_deleted", false)
            .order("created_at", { ascending: false });

        if (search) {
            query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`);
        }

        if (categoryId) {
            query = query.eq("category_id", categoryId);
        }

        if (isActive !== null && isActive !== "") {
            query = query.eq("is_active", isActive === "true");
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

        // Add caching headers for better performance
        response.headers.set("Cache-Control", "private, max-age=60, stale-while-revalidate=120");
        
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
            size_chart_url,
            size_chart_table,
            size_chart_columns,
            size_chart_guidelines,
            gender,
            age_group,
            theme,
            tags,
            track_inventory,
            low_stock_threshold,
            is_active,
            meta_title,
            meta_description,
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

        // Calculate total stock from variants if provided
        const totalStock = calculateTotalStock(variants);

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
                size_chart_url: size_chart_url || null,
                size_chart_table: size_chart_table || null,
                size_chart_columns: size_chart_columns || null,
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

        // Create variants if provided
        if (variants && Array.isArray(variants) && variants.length > 0) {
            const variantRecords = variants.map((v, index) => ({
                product_id: product.id,
                sku: v.sku || null,
                name: v.name || `Variant ${index + 1}`,
                size: v.size || null,
                color: v.color || null,
                style: v.style || null,
                material: v.material || null,
                price: parseFloat(v.price || base_price),
                compare_at_price: v.compare_at_price ? parseFloat(v.compare_at_price) : null,
                stock_quantity: v.stock_quantity || 0,
                is_available: v.is_available ?? true,
                image_url: v.image_url || null,
            }));

            const { error: variantsError } = await supabase.from("product_variants").insert(variantRecords);

            if (variantsError) {
                console.error("Variants creation error:", variantsError);
                // Product was created, but variants failed - log and continue
                // We'll return the product without variants, user can add them later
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
