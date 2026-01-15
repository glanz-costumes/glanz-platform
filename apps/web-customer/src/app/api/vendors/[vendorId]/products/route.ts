import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";

type Props = {
    params: Promise<{ vendorId: string }>;
};

export async function GET(request: NextRequest, { params }: Props) {
    const { vendorId } = await params;
    const searchParams = request.nextUrl.searchParams;
    const offset = parseInt(searchParams.get("offset") || "0", 10);
    const limit = parseInt(searchParams.get("limit") || "8", 10);

    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    // Fetch paginated products with variants and categories
    const { data: products, error } = await supabase
        .from("products")
        .select(
            "*, categories(id, name, slug), product_variants(id, stock_quantity, is_available, price, compare_at_price, color, size)"
        )
        .eq("vendor_id", vendorId)
        .eq("is_active", true)
        .eq("is_deleted", false)
        .order("order_count", { ascending: false })
        .range(offset, offset + limit - 1);

    if (error) {
        console.error("Error fetching products:", error);
        return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 });
    }

    // Format products for ProductCard component
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    interface ProductVariant {
        id: string;
        stock_quantity: number;
        is_available: boolean;
        price: number | null;
        compare_at_price: number | null;
        color: string | null;
        size: string | null;
    }

    interface ProductData {
        id: string;
        name: string;
        base_price: number;
        compare_at_price: number | null;
        primary_image_url: string | null;
        image_urls: string[] | null;
        slug: string;
        created_at: string;
        product_variants: ProductVariant[];
        categories: { id: string; name: string; slug: string } | null;
    }

    const formattedProducts = (products || []).map((p: ProductData) => {
        const variants = p.product_variants || [];
        const availableVariants = variants.filter((v: ProductVariant) => v.stock_quantity > 0 && v.is_available);

        let singleVariant = undefined;
        if (availableVariants.length === 1) {
            const v = availableVariants[0];
            singleVariant = {
                id: v.id,
                price: v.price || p.base_price,
                originalPrice: v.compare_at_price || p.compare_at_price || undefined,
                color: v.color || undefined,
                size: v.size || undefined,
                stock: v.stock_quantity,
            };
        }

        return {
            id: p.id,
            name: p.name,
            price: p.base_price,
            originalPrice: p.compare_at_price || undefined,
            image:
                p.primary_image_url ||
                p.image_urls?.[0] ||
                "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=1888&auto=format&fit=crop",
            category: p.categories?.name || undefined,
            slug: p.slug,
            isNew: new Date(p.created_at) > thirtyDaysAgo,
            inStock: availableVariants.length > 0,
            variantCount: availableVariants.length,
            singleVariant,
        };
    });

    return NextResponse.json({
        products: formattedProducts,
        hasMore: products && products.length >= limit,
    });
}
