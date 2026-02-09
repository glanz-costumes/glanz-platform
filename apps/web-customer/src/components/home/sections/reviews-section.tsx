import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { getTopReviews } from "@/services/home";
import { ReviewCard } from "@/components/home/review-card";

export async function ReviewsSection() {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);
    const topReviews = await getTopReviews(supabase, 6);

    if (topReviews.length === 0) return null;

    return (
        <section className="py-12 sm:py-16 bg-gray-50/50">
            <div className="container mx-auto px-4 sm:px-6">
                <div className="flex flex-col items-center text-center gap-2 mb-10">
                    <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                        What Our Customers Say
                    </h2>
                    <p className="text-gray-500 text-sm max-w-xl">
                        Real feedback from people who love our premium costumes
                    </p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {topReviews.map((review: any) => (
                        <ReviewCard key={review.id} review={review} />
                    ))}
                </div>
            </div>
        </section>
    );
}

export function ReviewsSkeleton() {
    return (
        <section className="py-12 sm:py-16 bg-gray-50/50">
            <div className="container mx-auto px-4 sm:px-6">
                <div className="flex flex-col items-center text-center gap-2 mb-10">
                    <div className="h-8 w-64 bg-gray-200 animate-pulse rounded-lg" />
                    <div className="h-4 w-96 bg-gray-100 animate-pulse rounded-lg" />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="h-48 bg-white rounded-2xl animate-pulse border border-gray-100" />
                    ))}
                </div>
            </div>
        </section>
    );
}
