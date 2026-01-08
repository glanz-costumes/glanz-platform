/**
 * Products API
 * GET /api/products - List vendor's products
 * POST /api/products - Create new product
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Create admin client for server-side operations
function createAdminClient() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    return createClient(supabaseUrl, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
    });
}

/**
 * Get vendor ID from authenticated user via vendor_members
 */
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

/**
 * List vendor's products with filters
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
            console.error("Auth error:", authError);
            return NextResponse.json({ error: "Invalid token" }, { status: 401 });
        }

        // Get vendor
        const vendorId = await getVendorId(supabase, user.id);
        if (!vendorId) {
            console.error("Vendor not found for user:", user.id);
            return NextResponse.json({ error: "Vendor not found. Please ensure you are associated with a vendor account." }, { status: 404 });
        }

        // Parse query params
        const { searchParams } = new URL(request.url);
        const search = searchParams.get("search");
        const categoryId = searchParams.get("category_id");
        const isActive = searchParams.get("is_active");
        const page = parseInt(searchParams.get("page") || "1");
        const limit = parseInt(searchParams.get("limit") || "20");

        // Build query - only fetch non-deleted products
        let query = supabase
            .from("products")
            .select(
                `
                *,
                category:categories(id, name, slug),
                variants:product_variants(*)
            `,
                { count: "exact" }
            )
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

        return NextResponse.json({
            products: filteredProducts,
            total: count,
            page,
            limit,
            totalPages: Math.ceil((count || 0) / limit),
        });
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

        // Generate slug
        const baseSlug = name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, "");

        // Check for unique slug within vendor
        const { data: existingSlugs } = await supabase
            .from("products")
            .select("slug")
            .eq("vendor_id", vendorId)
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

        // Calculate total stock from variants if provided
        let totalStock = 0;
        if (variants && Array.isArray(variants)) {
            totalStock = variants.reduce((sum, v) => sum + (v.stock_quantity || 0), 0);
        }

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
