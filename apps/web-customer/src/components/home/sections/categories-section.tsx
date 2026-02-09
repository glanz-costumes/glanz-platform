import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { getTopCategories, getGenderMinPrices } from "@/services/home";
import { CategoryGrid } from "@/components/category-grid";
import { VisualCategoryCard } from "@/components/home/visual-category-card";
import type { Category } from "@/types";

export async function CategoriesSection() {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);
    
    // Fetch categories and min prices in parallel
    const [categories, genderMinPrices]: [Category[], Record<string, number>] = await Promise.all([
        getTopCategories(supabase, 14).then((res) => (res.data || []) as Category[]),
        getGenderMinPrices(supabase),
    ]);

    return (
        <>
            {/* Category Icons */}
            <div className="bg-white py-4 sm:py-5 border-b border-gray-100">
                <div className="container mx-auto">
                    <CategoryGrid categories={categories} variant="icons" />
                </div>
            </div>

            {/* Visual Category Cards */}
            <section className="py-8 sm:py-10 bg-white">
                <div className="container mx-auto px-4 sm:px-6">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-12">
                        <div className="flex flex-col gap-1">
                            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 tracking-tight font-playfair-custom">
                                Shop by Collection
                            </h2>
                            <p className="text-gray-500 text-sm sm:text-base">Discover our curated premium collections</p>
                        </div>
                    </div>
                    
                    <div className="relative group">
                        <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 overflow-x-auto sm:overflow-visible pb-4 sm:pb-0 hide-scrollbar snap-x snap-mandatory">
                            <div className="min-w-[75%] sm:min-w-0 snap-start">
                                <VisualCategoryCard 
                                    title="Men"
                                    subtitle="CLASSIC"
                                    image="https://images.unsplash.com/photo-1488161628813-04466f872be2"
                                    href="/products?gender=male"
                                    badge={genderMinPrices["male"] ? `FROM ₹${genderMinPrices["male"]}` : "NEW"}
                                />
                            </div>
                            <div className="min-w-[75%] sm:min-w-0 snap-start">
                                <VisualCategoryCard 
                                    title="Women"
                                    subtitle="ELEGANT"
                                    image="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f"
                                    href="/products?gender=female"
                                    badge={genderMinPrices["female"] ? `FROM ₹${genderMinPrices["female"]}` : "NEW"}
                                />
                            </div>
                            <div className="min-w-[75%] sm:min-w-0 snap-start">
                                <VisualCategoryCard 
                                    title="Kids"
                                    subtitle="PLAYFUL"
                                    image="https://images.unsplash.com/photo-1519238263530-99bbe187c909"
                                    href="/products?gender=child"
                                    badge={genderMinPrices["child"] ? `FROM ₹${genderMinPrices["child"]}` : "NEW"}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </>
    );
}

export function CategoriesSkeleton() {
    return (
        <>
            <div className="bg-white py-4 sm:py-5 border-b border-gray-100">
                <div className="container mx-auto">
                    <div className="flex gap-6 overflow-hidden">
                        {[1, 2, 3, 4, 5, 6].map((i) => (
                            <div key={i} className="w-16 h-16 rounded-full bg-gray-100 animate-pulse shrink-0" />
                        ))}
                    </div>
                </div>
            </div>
            <section className="py-8 sm:py-10 bg-white">
                <div className="container mx-auto px-4 sm:px-6">
                    <div className="h-10 w-64 bg-gray-200 animate-pulse rounded mb-8" />
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="aspect-[4/5] bg-gray-100 animate-pulse rounded-3xl" />
                        ))}
                    </div>
                </div>
            </section>
        </>
    );
}
