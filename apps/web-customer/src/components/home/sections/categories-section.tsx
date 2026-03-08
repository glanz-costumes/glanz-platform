import Link from "next/link";
import { cookies } from "next/headers";
import { createServerClient } from "@glanz/supabase-client";
import { getGenderMinPrices, getTopCategories } from "@/services/home";
import { CategoryRibbon } from "../category-ribbon";
import { GenderHighlightCard } from "../gender-highlight-card";
import type { Category } from "@/types";

export async function CategoriesSection() {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);
    
    // Fetch categories and min prices in parallel
    const [categories]: [Category[], Record<string, number>] = await Promise.all([
        getTopCategories(supabase, 14).then((res) => (res.data || []) as Category[]),
        getGenderMinPrices(supabase),
    ]);

    return (
        <section className="pt-1 pb-4 sm:pt-2 sm:pb-8 bg-white">
            <div className="container mx-auto px-4">
                {/* Ribbon Section - Dynamic from DB */}
                <CategoryRibbon categories={categories} />

                {/* Section Header - Centered & Responsive */}
                <div className="flex flex-col items-center text-center gap-2 mb-4 relative">
                    <div className="flex flex-col gap-0.5 items-center">
                        <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-gray-900 tracking-tight font-playfair-custom leading-tight">
                            Shop by Category
                        </h2>
                        <p className="text-gray-600 text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] mt-2">
                            Curated Style Directions
                        </p>
                    </div>
                    <Link
                        href="/categories"
                        className="hidden sm:flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-slate-400 via-gray-700 to-black text-white rounded-xl font-bold text-sm hover:from-slate-300 hover:via-gray-600 hover:to-gray-900 transition-all shadow-lg hover:shadow-xl whitespace-nowrap absolute right-0 top-0"
                    >
                        Explore
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                        </svg>
                    </Link>
                </div>

                {/* Gender Highlights - Properly Designed Grid */}
                <div className="grid grid-cols-3 gap-3 sm:gap-14 border-t border-gray-50 pt-8 sm:pt-14 mt-4 max-w-6xl mx-auto">
                    <GenderHighlightCard 
                        title="men"
                        type="male"
                        href="/products?gender=male"
                        label="TRENDING"
                    />
                    <GenderHighlightCard 
                        title="women"
                        type="female"
                        href="/products?gender=female"
                        label="PREMIUM"
                    />
                    <GenderHighlightCard 
                        title="kids"
                        type="child"
                        href="/products?gender=child"
                        label="PLAYFUL"
                    />
                </div>
            </div>
        </section>
    );
}

export function CategoriesSkeleton() {
    return (
        <div className="w-full">
            <div className="bg-white py-4 sm:py-5 border-b border-gray-100 overflow-hidden">
                <div className="container mx-auto px-4">
                    <div className="flex gap-4 sm:gap-6 sm:justify-center">
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                            <div key={i} className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg bg-gray-100 shimmer-premium shrink-0" />
                        ))}
                    </div>
                </div>
            </div>
            <section className="pt-1 pb-4 sm:pt-2 sm:pb-8 bg-white">
                <div className="container mx-auto px-4">
                    <div className="flex flex-col items-center text-center gap-2 mb-6">
                        <div className="h-10 sm:h-16 w-64 sm:w-96 bg-gray-100 shimmer-premium rounded-xl" />
                        <div className="h-4 w-32 bg-gray-50 shimmer-premium rounded-lg mt-1" />
                    </div>
                    <div className="grid grid-cols-3 gap-3 sm:gap-14 max-w-6xl mx-auto pt-6 border-t border-gray-50">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="aspect-[3/4] sm:aspect-[4/5] bg-gray-50 shimmer-premium rounded-2xl" />
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
}
