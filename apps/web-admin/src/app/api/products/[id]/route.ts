/**
 * GET /api/products/[id] - Get single product (admin only) with variants and vendor
 * PATCH /api/products/[id] - Update product (admin only); e.g. reassign category_id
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

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = createAdminClient();
    const auth = await verifyAdmin(request, supabase);
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { id } = await params;

    const { data: product, error: productError } = await supabase
      .from("products")
      .select(`
        *,
        vendor:vendors!products_vendor_id_fkey(
          id,
          store_name,
          business_name,
          email,
          phone,
          status
        ),
        category:categories(id, name),
        colors:product_colors(
          id,
          color_name,
          color_slug,
          images:product_color_images(image_url, sort_order)
        )
      `)
      .eq("id", id)
      .filter("colors.is_deleted", "eq", false)
      .filter("colors.images.is_deleted", "eq", false)
      .single();

    if (productError || !product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const { data: variants } = await supabase
      .from("product_variants")
      .select("id, product_id, sku, name, size, color, color_id, style, material, price, compare_at_price, stock_quantity, is_available, image_url, is_deleted")
      .eq("product_id", id)
      .eq("is_deleted", false)
      .order("created_at", { ascending: true });

    return NextResponse.json({
      product: {
        ...product,
        variants: variants || [],
      },
    });
  } catch (error: any) {
    console.error("Product [id] API error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = createAdminClient();
    const auth = await verifyAdmin(request, supabase);
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { id } = await params;
    const body = await request.json();

    const updates: Record<string, unknown> = {};
    if (body.category_id !== undefined) {
      updates.category_id = body.category_id === "" || body.category_id === null ? null : body.category_id;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
    }

    const { data: product, error } = await supabase
      .from("products")
      .update(updates)
      .eq("id", id)
      .eq("is_deleted", false)
      .select("id, name, category_id, category:categories(id, name)")
      .single();

    if (error) {
      console.error("Product PATCH error:", error);
      return NextResponse.json({ error: error.message || "Update failed" }, { status: 500 });
    }
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ product });
  } catch (error: any) {
    console.error("Product PATCH API error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
