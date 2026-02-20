import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { getBanners } from "@/services/home";
import { HeroBanner, type HeroBannerData } from "@/components/home/hero-banner";
import type { BannerRow } from "@/types";

export async function HeroSection() {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);
    const rawBanners = await getBanners(supabase);

    // Map banners to component format
    const banners: HeroBannerData[] = rawBanners.map((b: BannerRow) => {
        let ctaLink = "/products";
        if (b.link_type === "category" && b.categories?.slug) {
            ctaLink = `/products?category=${b.categories.slug}`;
        } else if (b.link_type === "product" && b.product_id) {
            ctaLink = `/products?id=${b.product_id}`;
        } else if (b.link_type === "external" && b.link_url) {
            ctaLink = b.link_url;
        }

        return {
            id: b.id,
            image: b.image_url,
            mobileImage: b.mobile_image_url || undefined,
            title: b.title || "",
            subtitle: b.subtitle || undefined,
            video: b.video_url || undefined,
            ctaText: b.button_text,
            ctaLink,
        };
    });

    return <HeroBanner banners={banners} />;
}

export function HeroSkeleton() {
    return (
        <div className="w-full">
            {/* Mobile Skeleton */}
            <div className="lg:hidden px-4 pt-4">
                <div className="w-full aspect-[16/9] bg-gray-100 animate-pulse rounded-2xl flex items-end p-6">
                    <div className="space-y-3 w-full">
                        <div className="h-8 bg-gray-200 rounded-lg w-3/4" />
                        <div className="h-10 bg-gray-200 rounded-full w-32" />
                    </div>
                </div>
            </div>
            
            {/* Desktop Skeleton */}
            <div className="hidden lg:block px-8 pt-8 xl:px-12 xl:pt-10">
                <div className="w-full h-[380px] xl:h-[480px] bg-gray-100 shimmer-premium rounded-[2rem] flex items-center px-16 xl:px-24 border border-white shadow-xl">
                    <div className="max-w-xl space-y-6 w-full">
                        <div className="h-20 bg-gray-200/50 rounded-xl w-full" />
                        <div className="h-8 bg-gray-200/50 rounded-xl w-3/4" />
                        <div className="h-12 bg-gray-300/50 rounded-full w-48 mt-4" />
                    </div>
                </div>
            </div>
        </div>
    );
}
