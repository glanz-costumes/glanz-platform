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
        <section className="py-6 sm:py-8 bg-gray-50/50">
            <div className="container mx-auto px-4">
                <div className="flex flex-col items-center text-center gap-2 mb-6 sm:mb-10">
                    <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-gray-900 tracking-tight font-playfair-custom">
                        What Our Customers Say
                    </h2>
                    <p className="text-gray-500 text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] mt-2">
                        Real experiences from our community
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
        <section className="py-6 sm:py-8 bg-gray-50/50">
            <div className="container mx-auto px-4">
                <div className="flex flex-col items-center text-center gap-2 mb-6 sm:mb-10">
                    <div className="h-10 sm:h-16 w-64 sm:w-96 bg-gray-200 shimmer-premium rounded-xl" />
                    <div className="h-4 w-48 bg-gray-100 shimmer-premium rounded-lg mt-3" />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="h-48 bg-white rounded-2xl shimmer-premium border border-gray-100 shadow-sm" />
                    ))}
                </div>
            </div>
        </section>
    );
}
