/**
 * Products API (Admin)
 * GET /api/products - List products from all vendors
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";

async function verifyAdmin(request: NextRequest, supabase: any) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return { error: "Unauthorized", status: 401 };
  }
  
  const token = authHeader.substring(7);
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  
  if (authError || !user) {
    return { error: "Invalid token", status: 401 };
  }

  const { data: adminUser } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!adminUser || adminUser.role !== "admin") {
    return { error: "Forbidden", status: 403 };
  }

  return { user };
}

// GET - List products
export async function GET(request: NextRequest) {
  try {
    const supabase = createAdminClient();
    
    const auth = await verifyAdmin(request, supabase);
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { searchParams } = new URL(request.url);
    const vendorId = searchParams.get("vendorId");
    const search = searchParams.get("search");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");

    // Build query - only show available products
    let query = supabase
      .from("products")
      .select(`
        *,
        vendor:vendors!products_vendor_id_fkey(
          id,
          store_name,
          email
        )
      `, { count: "exact" })
      .eq("is_deleted", false)
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (vendorId) {
      query = query.eq("vendor_id", vendorId);
    }

    if (search) {
      query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`);
    }

    // Pagination
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    query = query.range(from, to);

    const { data: products, count, error } = await query;

    if (error) {
      console.error("Products fetch error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Get product variants for each product - only available variants with stock > 0
    const productIds = products?.map((p: any) => p.id) || [];
    let variants: any[] = [];
    
    if (productIds.length > 0) {
      const { data: variantsData } = await supabase
        .from("product_variants")
        .select("*")
        .in("product_id", productIds)
        .eq("is_deleted", false)
        .eq("is_available", true)
        .gt("stock_quantity", 0);

      variants = variantsData || [];
    }

    // Group variants by product_id
    const variantsMap = new Map<string, any[]>();
    variants.forEach((variant) => {
      const productId = variant.product_id;
      if (!variantsMap.has(productId)) {
        variantsMap.set(productId, []);
      }
      variantsMap.get(productId)!.push(variant);
    });

    // Filter products: show only products that have:
    // 1. Variants with stock > 0, OR
    // 2. No variants but total_stock > 0
    const availableProducts = products?.filter((product: any) => {
      const productVariants = variantsMap.get(product.id) || [];
      
      // If product has variants, check if any variant has stock
      if (productVariants.length > 0) {
        return productVariants.some((v: any) => (v.stock_quantity || 0) > 0);
      }
      
      // If product has no variants, check total_stock
      return (product.total_stock || 0) > 0;
    }) || [];

    // Add variants to products
    const productsWithVariants = availableProducts.map((product: any) => ({
      ...product,
      variants: variantsMap.get(product.id) || [],
    }));

    return NextResponse.json({
      products: productsWithVariants,
      total: count,
      page,
      limit,
      totalPages: Math.ceil((count || 0) / limit),
    });
  } catch (error: any) {
    console.error("Products API error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
