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
            title: b.title || "Premium Costumes",
            subtitle: b.subtitle || undefined,
            ctaText: b.button_text,
            ctaLink,
        };
    });

    return <HeroBanner banners={banners} />;
}

export function HeroSkeleton() {
    return (
        <div className="w-full aspect-video bg-gray-100 animate-pulse flex items-center justify-center">
            <div className="max-w-xl w-full px-6 space-y-4">
                <div className="h-12 bg-gray-200 rounded-lg w-3/4" />
                <div className="h-6 bg-gray-200 rounded-lg w-1/2" />
                <div className="h-12 bg-gray-300 rounded-full w-40" />
            </div>
        </div>
    );
}
