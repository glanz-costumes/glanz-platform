/* eslint-disable @typescript-eslint/no-explicit-any */
import { ArrowRight, MessageSquare, Phone, Shield, Truck, Zap } from "lucide-react";
import { Suspense } from "react";
import { TrustBadges } from "@/components/trust-badges";
import Link from "next/link";
import Image from "next/image";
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
import { CuratedCollections } from "@/components/home/sections/curated-collections";
import { ReviewsSection, ReviewsSkeleton } from "@/components/home/sections/reviews-section";
import { PersonalizedRecommendations } from "@/components/home/PersonalizedRecommendations";
import { RecentlyViewedSection } from "@/components/home/sections/recently-viewed-section";

const PUBLIC_SITE_URL = process.env.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
    title: "Glanz Costumes | Premium Costumes & Accessories Online",
    description:
        "Discover Glanz Costumes for premium quality costumes, accessories, and fashion. Shop our exclusive collection for every occasion. Fast shipping & easy returns.",
    keywords: [
        "costumes", "costumes kerala", "costumes kochi", "fashion kerala", "premium costumes", "glanz costumes",
    ],
    alternates: {
        canonical: "/",
    },
    openGraph: {
        type: "website",
        url: PUBLIC_SITE_URL,
        title: "Glanz Costumes | Premium Costumes & Accessories",
        description: "Discover Glanz Costumes for premium quality costumes and accessories.",
    },
};

// ISR: Revalidate every 2 minutes for fresh-enough content
export const revalidate = 120;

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

            {/* 3.5) Recently Viewed Section (Client Side) */}
            <RecentlyViewedSection />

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

            {/* 7) Personalized Recommendations (Client Side) */}
            <PersonalizedRecommendations />

            {/* 8) Customer Reviews (Streamed) */}
            <Suspense fallback={<ReviewsSkeleton />}>
                <ReviewsSection />
            </Suspense>

            {/* 8) Best Sellers (Streamed) */}
            <Suspense fallback={<ProductGridSkeleton />}>
                <BestSellersSection />
            </Suspense>

            {/* 9) Bulk Order Content Section (Static) - Light & Glassy Redesign */}
            <section className="py-12 sm:py-20 bg-white relative overflow-hidden">
                {/* Subtle Background Decoration */}
                <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
                    <div className="absolute top-1/4 -left-20 w-80 h-80 bg-primary/5 rounded-full blur-[100px]" />
                    <div className="absolute bottom-1/4 -right-20 w-80 h-80 bg-primary/10 rounded-full blur-[100px]" />
                </div>

                <div className="container mx-auto px-4 relative z-10">
                    <div className="relative bg-white/60 backdrop-blur-xl rounded-[3rem] border border-white/40 overflow-hidden shadow-[0_32px_64px_-16px_rgba(0,0,0,0.08)] flex flex-col lg:flex-row items-center">
                        <div className="w-full lg:w-3/5 px-8 sm:px-16 py-12 lg:py-20 text-center lg:text-left">
                            <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 backdrop-blur-md rounded-full mb-6 border border-primary/20">
                                <span className="w-2 h-2 bg-primary rounded-full animate-pulse" />
                                <span className="text-primary text-[10px] font-black tracking-[0.2em] uppercase">Premium Concierge</span>
                            </div>
                            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black font-playfair-custom text-gray-900 mb-6 leading-tight tracking-tight">
                                Planning a <span className="text-primary italic">Large Event?</span>
                            </h2>
                            <p className="text-gray-600 text-base sm:text-lg mb-10 leading-relaxed font-medium max-w-xl mx-auto lg:mx-0">
                                From corporate galas to grand school productions, our dedicated bulk order team ensures your event is dressed to perfection with exclusive pricing and personalized styling.
                            </p>
                            <div className="flex flex-col sm:flex-row items-center gap-4 lg:gap-6">
                                <a 
                                    href="https://wa.me/919605943208"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 bg-[#25D366] text-white text-xs font-black uppercase tracking-[0.2em] rounded-full hover:scale-105 transition-all shadow-xl shadow-green-500/20"
                                    aria-label="Contact bulk order team on WhatsApp"
                                >
                                    <MessageSquare size={16} />
                                    WhatsApp Us
                                </a>
                                <a 
                                    href="tel:+919605943208"
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 bg-white/80 backdrop-blur-md text-gray-900 border border-gray-200 text-xs font-black uppercase tracking-[0.2em] rounded-full hover:bg-white hover:scale-105 transition-all shadow-lg"
                                    aria-label="Call us for a bulk order quote"
                                >
                                    <Phone size={16} />
                                    Call for Quote
                                </a>
                            </div>
                        </div>

                        {/* Visual element for desktop */}
                        <div className="hidden lg:flex w-2/5 pr-16 justify-end items-center">
                            <div className="relative w-full max-w-[320px] aspect-square">
                                <div className="absolute inset-0 bg-linear-to-br from-primary/20 to-transparent rounded-[2.5rem] transform rotate-3 shadow-sm border border-white/60" />
                                <div className="absolute inset-0 bg-white/40 backdrop-blur-md rounded-[2.5rem] flex items-center justify-center border border-white shadow-xl">
                                    <svg className="w-24 h-24 text-primary/30" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                                    </svg>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 10) Trust Badges (Static) */}
            <TrustBadges />

            {/* 11) Final CTA Section (Static) - Light & Glassy Redesign */}
            <section className="py-20 sm:py-32 bg-gray-50/50 relative overflow-hidden">
                <div className="container mx-auto px-4 text-center relative z-10">
                    <div className="max-w-4xl mx-auto bg-white/40 backdrop-blur-lg rounded-[3rem] p-10 sm:p-20 border border-white shadow-[0_24px_48px_rgba(0,0,0,0.04)]">
                        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black font-playfair-custom text-gray-900 mb-8 leading-tight tracking-tight">
                            Ready to make your <span className="text-primary italic">next event</span> unforgettable?
                        </h2>
                        <p className="text-gray-500 text-lg sm:text-xl mb-12 max-w-2xl mx-auto leading-relaxed font-medium">
                            Discover our curated collections and find the style that defines you. Join thousands of happy customers who trust Glanz for their special moments.
                        </p>
                        <div className="flex justify-center">
                            <Link 
                                href="/products"
                                className="w-full sm:w-auto px-10 py-5 bg-gray-900 text-white text-xs font-black uppercase tracking-[0.2em] rounded-full hover:bg-black hover:scale-105 transition-all shadow-xl"
                            >
                                Shop Collections
                            </Link>
                        </div>

                        {/* Restored Contact Info */}
                        <div className="mt-12 pt-8 border-t border-gray-100 flex flex-col items-center gap-4">
                            <p className="text-gray-600 text-xs font-black uppercase tracking-[0.2em]">Immediate Assistance</p>
                            <div className="flex items-center gap-4 sm:gap-8">
                                <a href="https://wa.me/919605943208" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-gray-600 hover:text-[#25D366] transition-colors text-sm font-bold whitespace-nowrap" aria-label="Chat with support on WhatsApp">
                                    <MessageSquare size={18} className="text-[#25D366]" />
                                    WhatsApp
                                </a>
                                <div className="w-px h-4 bg-gray-200" />
                                <a href="tel:+919605943208" className="flex items-center gap-2 text-gray-600 hover:text-primary transition-colors text-sm font-bold whitespace-nowrap">
                                    <Phone size={18} className="text-primary" />
                                    +91 96059 43208
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
                
                {/* Background accents */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/5 rounded-full blur-[120px] pointer-events-none" />
            </section>
        </main>
    );
}
