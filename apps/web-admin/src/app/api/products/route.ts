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
    const categoryId = searchParams.get("categoryId");
    const search = searchParams.get("search");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");

    // Build query - all non-deleted products for admin list
    let query = supabase
      .from("products")
      .select(`
        *,
        vendor:vendors!products_vendor_id_fkey(
          id,
          store_name,
          email
        ),
        category:categories(id, name),
        colors:product_colors(
          id,
          color_name,
          color_slug,
          images:product_color_images(image_url, sort_order)
        )
      `, { count: "exact" })
      .eq("is_deleted", false)
      .filter("colors.is_deleted", "eq", false)
      .filter("colors.images.is_deleted", "eq", false)
      .order("created_at", { ascending: false });

    if (vendorId) {
      query = query.eq("vendor_id", vendorId);
    }

    if (categoryId) {
      query = query.eq("category_id", categoryId);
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

    const productIds = products?.map((p: any) => p.id) || [];
    const variantsMap = new Map<string, any[]>();

    if (productIds.length > 0) {
      const { data: variantsData } = await supabase
        .from("product_variants")
        .select("id, product_id, sku, name, size, color, color_id, price, stock_quantity, is_available, image_url")
        .in("product_id", productIds)
        .eq("is_deleted", false);

      (variantsData || []).forEach((v: any) => {
        if (!variantsMap.has(v.product_id)) variantsMap.set(v.product_id, []);
        variantsMap.get(v.product_id)!.push(v);
      });
    }

    const productsWithVariants = (products || []).map((product: any) => ({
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
