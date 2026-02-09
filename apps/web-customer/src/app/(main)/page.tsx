/* eslint-disable @typescript-eslint/no-explicit-any */
import { Suspense } from "react";
import { TrustBadges } from "@/components/trust-badges";
import Link from "next/link";
import type { Metadata } from "next";
import Script from "next/script";

// Import sections
import { HeroSection, HeroSkeleton } from "@/components/home/sections/hero-section";
import { CategoriesSection, CategoriesSkeleton } from "@/components/home/sections/categories-section";
import { PromotionsSection } from "@/components/home/sections/promotions-section";
import { FeaturedProductsSection } from "@/components/home/sections/featured-products-section";
import { TrendingSection } from "@/components/home/sections/trending-section";
import { NewArrivalsSection, ProductGridSkeleton } from "@/components/home/sections/new-arrivals-section";
import { BestSellersSection } from "@/components/home/sections/best-sellers-section";
import { ReviewsSection, ReviewsSkeleton } from "@/components/home/sections/reviews-section";

const PUBLIC_SITE_URL = process.env.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
    title: "Glanz Costumes | Premium Costumes & Accessories Online",
    description:
        "Discover Glanz Costumes for premium quality costumes, accessories, and fashion. Shop our exclusive collection for every occasion. Fast shipping & easy returns.",
    keywords: [
        "costumes", "costumes kerala", "costumes kochi", "fashion kerala", "premium costumes", "glanz costumes",
    ],
    openGraph: {
        type: "website",
        url: PUBLIC_SITE_URL,
        title: "Glanz Costumes | Premium Costumes & Accessories",
        description: "Discover Glanz Costumes for premium quality costumes and accessories.",
    },
};

export default async function Home() {
    // Schema Markup for Organization/Website
    const jsonLd: Record<string, unknown> = {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "Glanz Costumes",
        url: "https://glanzcostumes.com",
        potentialAction: {
            "@type": "SearchAction",
            target: "https://glanzcostumes.com/products?search={search_term_string}",
            "query-input": "required name=search_term_string",
        },
    };

    return (
        <main className="min-h-screen bg-background">
            <Script
                id="json-ld-website"
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            {/* 1) Hero Section (Streamed) */}
            <Suspense fallback={<HeroSkeleton />}>
                <HeroSection />
            </Suspense>

            {/* 2) Categories & Gender Cards (Streamed) */}
            <Suspense fallback={<CategoriesSkeleton />}>
                <CategoriesSection />
            </Suspense>

            {/* 3) Deals Section (Streamed) */}
            <Suspense fallback={<ProductGridSkeleton />}>
                <PromotionsSection />
            </Suspense>

            {/* 4) Featured Products (Streamed) */}
            <Suspense fallback={<ProductGridSkeleton />}>
                <FeaturedProductsSection />
            </Suspense>

            {/* 5) Trending Now (Streamed) */}
            <Suspense fallback={<ProductGridSkeleton />}>
                <TrendingSection />
            </Suspense>

            {/* 6) New Arrivals (Streamed) */}
            <Suspense fallback={<ProductGridSkeleton />}>
                <NewArrivalsSection />
            </Suspense>

            {/* 7) Customer Reviews (Streamed) */}
            <Suspense fallback={<ReviewsSkeleton />}>
                <ReviewsSection />
            </Suspense>

            {/* 8) Best Sellers (Streamed) */}
            <Suspense fallback={<ProductGridSkeleton />}>
                <BestSellersSection />
            </Suspense>

            {/* 9) Bulk Order Content Section (Static) */}
            <section className="py-16 sm:py-24 bg-white">
                <div className="container mx-auto px-4 sm:px-6">
                    <div className="bg-[#2e338e] rounded-[2rem] overflow-hidden relative shadow-2xl">
                        <div className="absolute inset-0 bg-linear-to-r from-black/40 to-transparent z-10" />
                        <div className="relative z-20 p-8 sm:p-12 md:p-16 flex flex-col md:flex-row items-center justify-between gap-10">
                            <div className="max-w-xl text-white">
                                <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold font-playfair-custom mb-6 leading-tight">
                                    Planning a Large Event? Get Bulk Rates!
                                </h2>
                                <p className="text-white/80 text-lg mb-8 leading-relaxed">
                                    Whether it's for school events, corporate parties, or large ceremonies, we offer special rates for bulk orders.
                                </p>
                                <div className="flex flex-wrap gap-4">
                                    <a 
                                        href="https://wa.me/919605943208" 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="bg-[#25D366] text-white px-8 py-4 rounded-full font-bold flex items-center gap-2 hover:scale-105 transition-transform shadow-lg"
                                    >
                                        WhatsApp Us
                                    </a>
                                    <a 
                                        href="tel:+919605943208" 
                                        className="bg-white text-[#2e338e] px-8 py-4 rounded-full font-bold flex items-center gap-2 hover:scale-105 transition-transform shadow-lg"
                                    >
                                        Call for Bulk
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 10) Trust Badges (Static) */}
            <section className="py-4 sm:py-6">
                <TrustBadges />
            </section>

            {/* 11) Final CTA Section (Static) */}
            <section className="py-16 sm:py-24 bg-white border-t border-gray-100">
                <div className="container mx-auto px-4 sm:px-6 text-center">
                    <div className="max-w-3xl mx-auto">
                        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold font-playfair-custom text-gray-900 mb-6 leading-tight">
                            Find the Perfect Look for Your Next Big Event
                        </h2>
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-10">
                            <Link
                                href="/products"
                                className="w-full sm:w-auto px-8 py-4 bg-primary text-white font-bold rounded-full shadow-lg hover:shadow-glow-primary hover:-translate-y-1 transition-all duration-300 tracking-wide uppercase text-sm"
                            >
                                Browse All Products
                            </Link>
                            <Link
                                href="/categories"
                                className="w-full sm:w-auto px-8 py-4 bg-white text-gray-900 font-bold rounded-full border border-gray-200 hover:border-primary hover:text-primary transition-all duration-300 text-sm"
                            >
                                Shop By Category
                            </Link>
                        </div>
                    </div>
                </div>
            </section>
        </main>
    );
}
