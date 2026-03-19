import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";

// Components
import { ReviewsPagination } from "./reviews-pagination";
import { ReviewsList } from "./reviews-list";

interface Review {
    id: string;
    created_at: string;
    rating: number;
    title: string;
    comment: string;
    is_approved: boolean;
    product_id: string;
    customer_id: string;
    products: { name: string } | null;
    user: { full_name: string } | null;
}

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);
    const resolvedSearchParams = await searchParams;

    const page = Number(resolvedSearchParams?.page) || 1;
    const itemsPerPage = 10;
    const from = (page - 1) * itemsPerPage;
    const to = from + itemsPerPage - 1;

    // Fetch reviews with related data
    const {
        data: reviews,
        error,
        count,
    } = await supabase
        .from("reviews")
        .select(
            `
            *,
            products (name),
            user:customer_id (full_name)
        `,
            { count: "exact" },
        )
        .order("updated_at", { ascending: false })
        .range(from, to);

    if (error) {
        console.error("Error fetching reviews:", error);
        return <div className="p-6 text-red-500">Failed to load reviews. Please try again later.</div>;
    }

    const totalPages = count ? Math.ceil(count / itemsPerPage) : 0;
    const reviewData = (reviews as unknown as Review[]) || [];

    return (
        <div>
            <header className="mb-6">
                <h1 className="text-xl md:text-2xl font-bold mb-1" style={{ color: "var(--admin-text)" }}>
                    Reviews
                </h1>
                <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                    Manage and approve customer product reviews
                </p>
            </header>

            {/* Reviews List (Handles both Desktop Table and Mobile Cards with Modal) */}
            <ReviewsList reviews={reviewData} />

            {/* Pagination Controls */}
            {count && count > 0 && <ReviewsPagination page={page} totalPages={totalPages} total={count} />}
        </div>
    );
}
