import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { VendorListing } from "./vendor-listing";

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

    // Fetch vendors with filters and locations for filter options
    let vendorsQuery = supabase
        .from("vendors")
        .select("*")
        .eq("status", "active")
        .order("rating_average", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false })
        .limit(50);

    if (params.city) {
        vendorsQuery = vendorsQuery.eq("city", params.city);
    }
    if (params.state) {
        vendorsQuery = vendorsQuery.eq("state", params.state);
    }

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
    const locations = locationsResult.data || [];
    
    if (vendorsResult.error) {
        console.error("Error fetching vendors:", vendorsResult.error);
    }

    // Get unique cities and states
    const uniqueCities = Array.from(new Set(locations.map((l) => l.city).filter(Boolean))).sort();
    const uniqueStates = Array.from(new Set(locations.map((l) => l.state).filter(Boolean))).sort();

    // Filter vendors by search if provided
    let filteredVendors = vendors;
    if (params.search) {
        const searchLower = params.search.toLowerCase();
        filteredVendors = vendors.filter(
            (v) =>
                v.store_name.toLowerCase().includes(searchLower) ||
                v.business_name?.toLowerCase().includes(searchLower) ||
                v.description?.toLowerCase().includes(searchLower) ||
                v.city?.toLowerCase().includes(searchLower) ||
                v.state?.toLowerCase().includes(searchLower)
        );
    }

    return <VendorListing vendors={filteredVendors} cities={uniqueCities} states={uniqueStates} filters={params} />;
}
