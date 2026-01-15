import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { VendorListing } from "./vendor-listing";

const VENDORS_PER_PAGE = 8;

type Props = {
    searchParams: Promise<{
        city?: string;
        state?: string;
        search?: string;
    }>;
};

export default async function VendorsPage({ searchParams }: Props) {
    const params = await searchParams;
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    // Build vendors query with count for pagination
    let vendorsQuery = supabase
        .from("vendors")
        .select("*", { count: "exact" })
        .eq("status", "active")
        .order("rating_average", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });

    // Apply filters
    if (params.city) {
        vendorsQuery = vendorsQuery.eq("city", params.city);
    }
    if (params.state) {
        vendorsQuery = vendorsQuery.eq("state", params.state);
    }
    if (params.search && params.search.trim()) {
        vendorsQuery = vendorsQuery.or(
            `store_name.ilike.%${params.search}%,business_name.ilike.%${params.search}%,description.ilike.%${params.search}%,city.ilike.%${params.search}%,state.ilike.%${params.search}%`
        );
    }

    // Apply initial pagination
    vendorsQuery = vendorsQuery.limit(VENDORS_PER_PAGE);

    // Fetch locations for filter dropdowns
    const [vendorsResult, locationsResult] = await Promise.all([
        vendorsQuery,
        supabase
            .from("vendors")
            .select("city, state")
            .eq("status", "active")
            .not("city", "is", null)
            .not("state", "is", null),
    ]);

    const vendors = vendorsResult.data || [];
    const totalCount = vendorsResult.count || 0;
    const locations = locationsResult.data || [];

    if (vendorsResult.error) {
        console.error("Error fetching vendors:", vendorsResult.error);
    }

    // Fetch actual product counts for each vendor
    const vendorIds = vendors.map((v) => v.id);
    const productCounts: Record<string, number> = {};

    if (vendorIds.length > 0) {
        const { data: productCountData } = await supabase
            .from("products")
            .select("vendor_id")
            .in("vendor_id", vendorIds)
            .eq("is_active", true)
            .eq("is_deleted", false);

        if (productCountData) {
            for (const product of productCountData) {
                if (product.vendor_id) {
                    productCounts[product.vendor_id] = (productCounts[product.vendor_id] || 0) + 1;
                }
            }
        }
    }

    // Merge product counts into vendor data
    const vendorsWithCounts = vendors.map((vendor) => ({
        ...vendor,
        active_product_count: productCounts[vendor.id] || 0,
    }));

    // Get unique cities and states
    const uniqueCities = Array.from(new Set(locations.map((l) => l.city).filter(Boolean))).sort();
    const uniqueStates = Array.from(new Set(locations.map((l) => l.state).filter(Boolean))).sort();

    return (
        <VendorListing
            vendors={vendorsWithCounts}
            totalCount={totalCount}
            cities={uniqueCities}
            states={uniqueStates}
            filters={params}
        />
    );
}
